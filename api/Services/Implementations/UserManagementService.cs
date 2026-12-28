using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.Common.Security;
using DoubleV.Api.DTOs.Clients;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.DTOs.Users;
using DoubleV.Api.Mappings;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class UserManagementService : IUserManagementService
{
    private readonly IUserRepository _userRepository;
    private readonly IClientRepository _clientRepository;
    private readonly IAuditLogRepository _auditLogRepository;

    public UserManagementService(
        IUserRepository userRepository,
        IClientRepository clientRepository,
        IAuditLogRepository auditLogRepository)
    {
        _userRepository = userRepository;
        _clientRepository = clientRepository;
        _auditLogRepository = auditLogRepository;
    }

    public async Task<IEnumerable<UserSummaryDto>> GetUsersAsync(string? roleFilter = null)
    {
        var users = await _userRepository.GetAllAsync(roleFilter);
        return users.Select(u => u.ToUserSummaryDto());
    }

    public async Task<UserSummaryDto> CreateUserAsync(CreateUserDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        string normalizedEmail = dto.Email.Trim();
        if (await _userRepository.EmailExistsAsync(normalizedEmail))
        {
            throw new AppException("An account with this email already exists.", StatusCodes.Status409Conflict);
        }

        var roleId = await _userRepository.GetRoleIdByNameAsync(dto.Role)
            ?? throw new AppException($"Invalid role '{dto.Role}'.", StatusCodes.Status400BadRequest);

        string? normalizedTin = string.IsNullOrWhiteSpace(dto.TinNumber) ? null : dto.TinNumber.Trim();
        if (dto.Role == Roles.Client && normalizedTin is not null && await _clientRepository.TinExistsAsync(normalizedTin))
        {
            throw new AppException($"A client organization with TIN '{normalizedTin}' already exists.", StatusCodes.Status409Conflict);
        }

        var userId = await _userRepository.CreateAsync(new User
        {
            RoleId = roleId,
            Email = normalizedEmail,
            PasswordHash = PasswordHasher.Hash(dto.Password),
            FullName = dto.FullName.Trim(),
            Phone = dto.Phone?.Trim(),
            Department = dto.Department?.Trim(),
            AvatarInitials = AvatarHelper.BuildInitials(dto.FullName),
            IsActive = true
        });

        if (dto.Role == Roles.Client)
        {
            await _clientRepository.CreateAsync(new ClientProfile
            {
                UserId = userId,
                CompanyName = string.IsNullOrWhiteSpace(dto.CompanyName) ? $"{dto.FullName.Trim()} Enterprise" : dto.CompanyName.Trim(),
                TinNumber = normalizedTin ?? $"000-{userId:D3}-000-000",
                RdoCode = string.IsNullOrWhiteSpace(dto.RdoCode) ? "044 - Taguig-Pateros" : dto.RdoCode.Trim(),
                ContactPerson = dto.FullName.Trim(),
                ContactEmail = normalizedEmail,
                ContactPhone = dto.Phone?.Trim(),
                TaxClassification = "VAT Registered",
                ComplianceRate = 100.00m,
                Status = "Onboarding"
            });
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "CreateUser",
            EntityName = "Users",
            EntityId = userId.ToString(),
            Details = $"Created {dto.Role} account for {normalizedEmail}."
        });

        var created = await _userRepository.GetByIdAsync(userId);
        return created!.ToUserSummaryDto();
    }

    public async Task<UserSummaryDto> UpdateUserAsync(int targetUserId, UpdateUserDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var user = await _userRepository.GetByIdAsync(targetUserId)
            ?? throw new AppException("User account not found.", StatusCodes.Status404NotFound);

        if (targetUserId == actorUserId)
        {
            if (!dto.IsActive)
            {
                throw new AppException("You cannot deactivate your own account.", StatusCodes.Status400BadRequest);
            }

            if (!dto.Role.Equals(user.RoleName, StringComparison.OrdinalIgnoreCase))
            {
                throw new AppException("You cannot change your own role.", StatusCodes.Status400BadRequest);
            }
        }

        string normalizedEmail = dto.Email.Trim();
        if (await _userRepository.EmailExistsAsync(normalizedEmail, excludeUserId: targetUserId))
        {
            throw new AppException("Another account already uses this email address.", StatusCodes.Status409Conflict);
        }

        var roleId = await _userRepository.GetRoleIdByNameAsync(dto.Role)
            ?? throw new AppException($"Invalid role '{dto.Role}'.", StatusCodes.Status400BadRequest);

        user.RoleId = roleId;
        user.Email = normalizedEmail;
        user.FullName = dto.FullName.Trim();
        user.Phone = dto.Phone?.Trim();
        user.Department = dto.Department?.Trim();
        user.AvatarInitials = AvatarHelper.BuildInitials(dto.FullName);
        user.IsActive = dto.IsActive;
        if (!string.IsNullOrWhiteSpace(dto.NewPassword))
        {
            user.PasswordHash = PasswordHasher.Hash(dto.NewPassword);
        }

        await _userRepository.UpdateAsync(user);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "SuperAdminUpdateUser",
            EntityName = "Users",
            EntityId = targetUserId.ToString(),
            Details = $"Updated user #{targetUserId} ({user.Email}, role: {dto.Role})."
        });

        var refreshed = await _userRepository.GetByIdAsync(targetUserId);
        return refreshed!.ToUserSummaryDto();
    }

    public async Task ToggleUserActiveAsync(int targetUserId, bool isActive, int actorUserId, string actorEmail, string actorRole)
    {
        if (targetUserId == actorUserId && !isActive)
        {
            throw new AppException("You cannot deactivate your own account.", StatusCodes.Status400BadRequest);
        }

        bool updated = await _userRepository.SetActiveStatusAsync(targetUserId, isActive);
        if (!updated)
        {
            throw new AppException("User account not found.", StatusCodes.Status404NotFound);
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = isActive ? "ActivateUser" : "DeactivateUser",
            EntityName = "Users",
            EntityId = targetUserId.ToString(),
            Details = $"Set user #{targetUserId} active status to {isActive}."
        });
    }

    public async Task<IEnumerable<ClientSummaryDto>> GetClientsAsync(int userId, string role)
    {
        if (role == Roles.Staff)
        {
            return (await _clientRepository.GetByAssignedStaffIdAsync(userId)).Select(c => c.ToClientSummaryDto());
        }

        if (role == Roles.Client)
        {
            var single = await _clientRepository.GetByUserIdAsync(userId);
            return single is null ? Array.Empty<ClientSummaryDto>() : new[] { single.ToClientSummaryDto() };
        }

        return (await _clientRepository.GetAllAsync()).Select(c => c.ToClientSummaryDto());
    }

    public async Task<ClientSummaryDto> UpdateClientAsync(int clientId, UpdateClientDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var client = await _clientRepository.GetByIdAsync(clientId)
            ?? throw new AppException("Client organization not found.", StatusCodes.Status404NotFound);

        string nextTin = string.IsNullOrWhiteSpace(dto.TinNumber) ? client.TinNumber : dto.TinNumber.Trim();
        if (await _clientRepository.TinExistsAsync(nextTin, excludeClientId: clientId))
        {
            throw new AppException($"Another client organization already uses TIN '{nextTin}'.", StatusCodes.Status409Conflict);
        }

        string nextStatus = string.IsNullOrWhiteSpace(dto.Status) ? client.Status : dto.Status.Trim();
        if (!ComplianceStatuses.ValidClientStatuses.Contains(nextStatus))
        {
            throw new AppException($"Invalid client status '{nextStatus}'.", StatusCodes.Status400BadRequest);
        }

        client.CompanyName = string.IsNullOrWhiteSpace(dto.CompanyName) ? client.CompanyName : dto.CompanyName.Trim();
        client.TinNumber = nextTin;
        client.RdoCode = string.IsNullOrWhiteSpace(dto.RdoCode) ? client.RdoCode : dto.RdoCode.Trim();
        client.Industry = dto.Industry?.Trim();
        client.BusinessAddress = dto.BusinessAddress?.Trim();
        client.ContactPerson = dto.ContactPerson?.Trim();
        client.ContactEmail = dto.ContactEmail?.Trim();
        client.ContactPhone = dto.ContactPhone?.Trim();
        client.TaxClassification = string.IsNullOrWhiteSpace(dto.TaxClassification) ? client.TaxClassification : dto.TaxClassification.Trim();
        client.AssignedStaffId = dto.AssignedStaffId;
        client.AssignedAdminId = dto.AssignedAdminId;
        client.ComplianceRate = Math.Clamp(dto.ComplianceRate, 0m, 100m);
        client.Status = nextStatus;

        await _clientRepository.UpdateAsync(client);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "SuperAdminUpdateClient",
            EntityName = "Clients",
            EntityId = clientId.ToString(),
            Details = $"Updated client '{client.CompanyName}' (TIN {client.TinNumber})."
        });

        var refreshed = await _clientRepository.GetByIdAsync(clientId);
        return refreshed!.ToClientSummaryDto();
    }

    public async Task AssignStaffToClientAsync(int clientId, int? staffUserId, int actorUserId, string actorEmail, string actorRole)
    {
        if (staffUserId.HasValue)
        {
            var staffUser = await _userRepository.GetByIdAsync(staffUserId.Value);
            if (staffUser is null || !staffUser.IsActive || staffUser.RoleName != Roles.Staff)
            {
                throw new AppException("Assigned officer must be an active Staff account.", StatusCodes.Status400BadRequest);
            }
        }

        bool updated = await _clientRepository.AssignStaffAsync(clientId, staffUserId);
        if (!updated)
        {
            throw new AppException("Client organization not found.", StatusCodes.Status404NotFound);
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "AssignStaff",
            EntityName = "Clients",
            EntityId = clientId.ToString(),
            Details = $"Assigned Staff User #{staffUserId?.ToString() ?? "Unassigned"} to Client #{clientId}."
        });
    }

    public async Task<IEnumerable<AuditLogDto>> GetAuditLogsAsync(int take = 50)
    {
        var logs = await _auditLogRepository.GetRecentAsync(take);
        return logs.Select(l => l.ToDto());
    }
}
