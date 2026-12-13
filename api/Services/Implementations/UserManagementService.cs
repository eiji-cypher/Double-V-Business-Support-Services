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
