using System.Text.Json;
using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.DTOs.Profile;
using DoubleV.Api.Mappings;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class ProfileSettingsService : IProfileSettingsService
{
    private const int MaxPendingRequestsPerUser = 3;

    private readonly IUserRepository _userRepository;
    private readonly IClientRepository _clientRepository;
    private readonly IProfileChangeRepository _changeRepository;
    private readonly INotificationRepository _notificationRepository;
    private readonly IAuditLogRepository _auditLogRepository;

    public ProfileSettingsService(
        IUserRepository userRepository,
        IClientRepository clientRepository,
        IProfileChangeRepository changeRepository,
        INotificationRepository notificationRepository,
        IAuditLogRepository auditLogRepository)
    {
        _userRepository = userRepository;
        _clientRepository = clientRepository;
        _changeRepository = changeRepository;
        _notificationRepository = notificationRepository;
        _auditLogRepository = auditLogRepository;
    }

    public async Task<MySettingsDto> GetMySettingsAsync(int userId)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new AppException("User account not found.", StatusCodes.Status404NotFound);
        var client = await _clientRepository.GetByUserIdAsync(userId);
        var requests = (await _changeRepository.GetByRequesterAsync(userId)).Select(r => r.ToDto()).ToList();

        return new MySettingsDto
        {
            User = user.ToUserSummaryDto(),
            Client = client?.ToClientSummaryDto(),
            RequiresAdminApproval = user.RoleName is Roles.Client or Roles.Staff,
            MyChangeRequests = requests
        };
    }

    public async Task<ProfileUpdateResultDto> SubmitProfileUpdateAsync(int userId, string role, UpdateMyProfileDto dto)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new AppException("User account not found.", StatusCodes.Status404NotFound);
        var client = await _clientRepository.GetByUserIdAsync(userId);

        // SuperAdmin and Admin profile edits apply immediately
        if (role is Roles.SuperAdmin or Roles.Admin)
        {
            user.FullName = dto.FullName.Trim();
            user.Phone = dto.Phone?.Trim();
            user.Department = dto.Department?.Trim();
            user.AvatarInitials = AvatarHelper.BuildInitials(user.FullName);

            await _userRepository.UpdateAsync(user);
            await _auditLogRepository.AddAsync(new AuditLog
            {
                UserId = user.Id,
                UserEmail = user.Email,
                UserRole = user.RoleName,
                Action = "UpdateOwnProfile",
                EntityName = "Users",
                EntityId = user.Id.ToString(),
                Details = $"Updated account profile settings directly ({user.FullName})."
            });

            return new ProfileUpdateResultDto
            {
                AppliedImmediately = true,
                StatusMessage = "Your account settings have been updated."
            };
        }

        // Rate-limit pending change requests to prevent queue flooding
        var existingRequests = await _changeRepository.GetByRequesterAsync(userId);
        int pendingCount = existingRequests.Count(r => r.Status.Equals("Pending", StringComparison.OrdinalIgnoreCase));
        if (pendingCount >= MaxPendingRequestsPerUser)
        {
            throw new AppException(
                "You already have pending profile change requests awaiting review. Please wait for Admin approval before submitting another.",
                StatusCodes.Status400BadRequest);
        }

        var currentMap = new Dictionary<string, string?>
        {
            ["fullName"] = user.FullName,
            ["phone"] = user.Phone,
            ["department"] = user.Department
        };
        var proposedMap = new Dictionary<string, string?>
        {
            ["fullName"] = dto.FullName.Trim(),
            ["phone"] = dto.Phone?.Trim(),
            ["department"] = dto.Department?.Trim()
        };

        if (client is not null)
        {
            currentMap["companyName"] = client.CompanyName;
            currentMap["rdoCode"] = client.RdoCode;
            currentMap["industry"] = client.Industry;
            currentMap["businessAddress"] = client.BusinessAddress;
            currentMap["contactPerson"] = client.ContactPerson;
            currentMap["contactPhone"] = client.ContactPhone;

            proposedMap["companyName"] = string.IsNullOrWhiteSpace(dto.CompanyName) ? client.CompanyName : dto.CompanyName.Trim();
            proposedMap["rdoCode"] = string.IsNullOrWhiteSpace(dto.RdoCode) ? client.RdoCode : dto.RdoCode.Trim();
            proposedMap["industry"] = dto.Industry?.Trim() ?? client.Industry;
            proposedMap["businessAddress"] = dto.BusinessAddress?.Trim() ?? client.BusinessAddress;
            proposedMap["contactPerson"] = dto.ContactPerson?.Trim() ?? client.ContactPerson;
            proposedMap["contactPhone"] = dto.ContactPhone?.Trim() ?? client.ContactPhone;
        }

        var reqId = await _changeRepository.CreateAsync(new ProfileChangeRequest
        {
            RequesterUserId = user.Id,
            RequesterRole = user.RoleName,
            TargetClientId = client?.Id,
            CurrentValuesJson = JsonSerializer.Serialize(currentMap),
            ProposedValuesJson = JsonSerializer.Serialize(proposedMap),
            Status = "Pending"
        });

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = user.Id,
            UserEmail = user.Email,
            UserRole = user.RoleName,
            Action = "SubmitProfileChangeRequest",
            EntityName = "ProfileChangeRequests",
            EntityId = reqId.ToString(),
            Details = $"{user.RoleName} {user.FullName} submitted profile changes awaiting Admin approval."
        });

        await _notificationRepository.CreateForRolesAsync(
            new[] { Roles.Admin, Roles.SuperAdmin },
            $"Profile Approval Needed ({user.RoleName})",
            $"{user.FullName} ({user.Email}) requested updates to their account details. Please review and approve or reject.",
            "Approval");

        var created = await _changeRepository.GetByIdAsync(reqId);
        return new ProfileUpdateResultDto
        {
            AppliedImmediately = false,
            StatusMessage = "Your profile changes were submitted and are pending Admin approval.",
            ChangeRequest = created?.ToDto()
        };
    }

    public async Task<IEnumerable<ProfileChangeRequestDto>> GetChangeRequestsAsync(string? status = null)
    {
        var items = await _changeRepository.GetAllAsync(status);
        return items.Select(r => r.ToDto());
    }

    public async Task<ProfileChangeRequestDto> ReviewChangeRequestAsync(
        int requestId,
        ReviewChangeRequestDto dto,
        int reviewerId,
        string reviewerEmail,
        string reviewerRole)
    {
        var request = await _changeRepository.GetByIdAsync(requestId)
            ?? throw new AppException("Profile change request not found.", StatusCodes.Status404NotFound);

        if (!request.Status.Equals("Pending", StringComparison.OrdinalIgnoreCase))
        {
            throw new AppException("This change request has already been reviewed.", StatusCodes.Status409Conflict);
        }

        string nextStatus = dto.Approve ? "Approved" : "Rejected";

        // Claim the pending row atomically before applying changes (prevents TOCTOU double-approval)
        bool claimed = await _changeRepository.UpdateReviewAsync(requestId, nextStatus, reviewerId, dto.ReviewNotes?.Trim());
        if (!claimed)
        {
            throw new AppException("This change request was already reviewed by another administrator.", StatusCodes.Status409Conflict);
        }

        if (dto.Approve)
        {
            var proposed = JsonSerializer.Deserialize<Dictionary<string, string?>>(request.ProposedValuesJson) ?? new();
            var targetUser = await _userRepository.GetByIdAsync(request.RequesterUserId)
                ?? throw new AppException("Requester user account not found.", StatusCodes.Status404NotFound);

            if (proposed.TryGetValue("fullName", out var fn) && !string.IsNullOrWhiteSpace(fn))
            {
                targetUser.FullName = fn;
                targetUser.AvatarInitials = AvatarHelper.BuildInitials(fn);
            }
            if (proposed.TryGetValue("phone", out var ph)) targetUser.Phone = ph;
            if (proposed.TryGetValue("department", out var dept)) targetUser.Department = dept;

            await _userRepository.UpdateAsync(targetUser);

            if (request.TargetClientId.HasValue)
            {
                var client = await _clientRepository.GetByIdAsync(request.TargetClientId.Value);
                if (client is not null)
                {
                    if (proposed.TryGetValue("companyName", out var cn) && !string.IsNullOrWhiteSpace(cn)) client.CompanyName = cn;
                    if (proposed.TryGetValue("rdoCode", out var rdo) && !string.IsNullOrWhiteSpace(rdo)) client.RdoCode = rdo;
                    if (proposed.TryGetValue("industry", out var ind)) client.Industry = ind;
                    if (proposed.TryGetValue("businessAddress", out var addr)) client.BusinessAddress = addr;
                    if (proposed.TryGetValue("contactPerson", out var cp)) client.ContactPerson = cp;
                    if (proposed.TryGetValue("contactPhone", out var cph)) client.ContactPhone = cph;

                    await _clientRepository.UpdateAsync(client);
                }
            }
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = reviewerId,
            UserEmail = reviewerEmail,
            UserRole = reviewerRole,
            Action = dto.Approve ? "ApproveProfileChange" : "RejectProfileChange",
            EntityName = "ProfileChangeRequests",
            EntityId = requestId.ToString(),
            Details = $"{nextStatus} profile edit request from {request.RequesterEmail}. Notes: {dto.ReviewNotes ?? "None"}"
        });

        await _notificationRepository.CreateAsync(new Notification
        {
            UserId = request.RequesterUserId,
            Title = dto.Approve ? "Profile Changes Approved" : "Profile Changes Declined",
            Message = dto.Approve
                ? "Your submitted account detail changes were approved by Admin and are now live."
                : $"Your profile change request was declined. Reason: {dto.ReviewNotes ?? "Please contact Admin Operations."}",
            Category = "Approval"
        });

        var updated = await _changeRepository.GetByIdAsync(requestId);
        return updated!.ToDto();
    }
}
