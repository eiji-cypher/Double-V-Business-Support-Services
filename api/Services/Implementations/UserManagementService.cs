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
        var existing = await _userRepository.GetByEmailAsync(dto.Email.Trim());
        if (existing is not null)
        {
            throw new AppException("An account with this email already exists.", StatusCodes.Status409Conflict);
        }

        var roleId = await _userRepository.GetRoleIdByNameAsync(dto.Role)
            ?? throw new AppException($"Invalid role '{dto.Role}'.", StatusCodes.Status400BadRequest);

        var initials = string.Concat(dto.FullName
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Take(2)
            .Select(p => char.ToUpperInvariant(p[0])));

        var userId = await _userRepository.CreateAsync(new User
        {
            RoleId = roleId,
            Email = dto.Email.Trim(),
            PasswordHash = PasswordHasher.Hash(dto.Password),
            FullName = dto.FullName.Trim(),
            Phone = dto.Phone,
            Department = dto.Department,
            AvatarInitials = string.IsNullOrWhiteSpace(initials) ? "DV" : initials,
            IsActive = true
        });

        if (dto.Role == Roles.Client)
        {
            await _clientRepository.CreateAsync(new ClientProfile
            {
                UserId = userId,
                CompanyName = string.IsNullOrWhiteSpace(dto.CompanyName) ? $"{dto.FullName} Enterprise" : dto.CompanyName.Trim(),
                TinNumber = string.IsNullOrWhiteSpace(dto.TinNumber) ? $"000-{userId:D3}-000-000" : dto.TinNumber.Trim(),
                RdoCode = string.IsNullOrWhiteSpace(dto.RdoCode) ? "044 - Taguig-Pateros" : dto.RdoCode.Trim(),
                ContactPerson = dto.FullName.Trim(),
                ContactEmail = dto.Email.Trim(),
                ContactPhone = dto.Phone,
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
            Details = $"Created {dto.Role} account for {dto.Email}."
        });

        var created = await _userRepository.GetByIdAsync(userId);
        return created!.ToUserSummaryDto();
    }

    public async Task<UserSummaryDto> UpdateUserAsync(int targetUserId, UpdateUserDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var user = await _userRepository.GetByIdAsync(targetUserId)
            ?? throw new AppException("User account not found.", StatusCodes.Status404NotFound);

        var roleId = await _userRepository.GetRoleIdByNameAsync(dto.Role)
            ?? throw new AppException($"Invalid role '{dto.Role}'.", StatusCodes.Status400BadRequest);

        var initials = string.Concat(dto.FullName
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Take(2)
            .Select(p => char.ToUpperInvariant(p[0])));

        user.RoleId = roleId;
        user.Email = dto.Email.Trim();
        user.FullName = dto.FullName.Trim();
        user.Phone = dto.Phone?.Trim();
        user.Department = dto.Department?.Trim();
        user.AvatarInitials = string.IsNullOrWhiteSpace(initials) ? "DV" : initials;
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

        await _userRepository.SetActiveStatusAsync(targetUserId, isActive);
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

        client.CompanyName = string.IsNullOrWhiteSpace(dto.CompanyName) ? client.CompanyName : dto.CompanyName.Trim();
        client.TinNumber = string.IsNullOrWhiteSpace(dto.TinNumber) ? client.TinNumber : dto.TinNumber.Trim();
        client.RdoCode = string.IsNullOrWhiteSpace(dto.RdoCode) ? client.RdoCode : dto.RdoCode.Trim();
        client.Industry = dto.Industry?.Trim();
        client.BusinessAddress = dto.BusinessAddress?.Trim();
        client.ContactPerson = dto.ContactPerson?.Trim();
        client.ContactEmail = dto.ContactEmail?.Trim();
        client.ContactPhone = dto.ContactPhone?.Trim();
        client.TaxClassification = string.IsNullOrWhiteSpace(dto.TaxClassification) ? client.TaxClassification : dto.TaxClassification.Trim();
        client.AssignedStaffId = dto.AssignedStaffId;
        client.AssignedAdminId = dto.AssignedAdminId;
        client.ComplianceRate = dto.ComplianceRate;
        client.Status = string.IsNullOrWhiteSpace(dto.Status) ? client.Status : dto.Status.Trim();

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
        await _clientRepository.AssignStaffAsync(clientId, staffUserId);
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
