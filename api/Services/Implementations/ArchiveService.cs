using DoubleV.Api.Common.Constants;
using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.DTOs.Archive;
using DoubleV.Api.Mappings;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class ArchiveService : IArchiveService
{
    private static readonly HashSet<string> ValidEntityTypes = new(StringComparer.Ordinal)
    {
        "User", "Client", "TaxFiling", "ComplianceTask", "ClientDocument"
    };

    private readonly IArchiveRepository _archiveRepository;
    private readonly IUserRepository _userRepository;
    private readonly IClientRepository _clientRepository;
    private readonly ITaxFilingRepository _taxFilingRepository;
    private readonly ITaskRepository _taskRepository;
    private readonly IDocumentRepository _documentRepository;
    private readonly IAuditLogRepository _auditLogRepository;
    private readonly INotificationRepository _notificationRepository;

    public ArchiveService(
        IArchiveRepository archiveRepository,
        IUserRepository userRepository,
        IClientRepository clientRepository,
        ITaxFilingRepository taxFilingRepository,
        ITaskRepository taskRepository,
        IDocumentRepository documentRepository,
        IAuditLogRepository auditLogRepository,
        INotificationRepository notificationRepository)
    {
        _archiveRepository = archiveRepository;
        _userRepository = userRepository;
        _clientRepository = clientRepository;
        _taxFilingRepository = taxFilingRepository;
        _taskRepository = taskRepository;
        _documentRepository = documentRepository;
        _auditLogRepository = auditLogRepository;
        _notificationRepository = notificationRepository;
    }

    public async Task<IEnumerable<ArchivedRecordDto>> GetArchivedAsync(string? entityType = null)
    {
        if (!string.IsNullOrWhiteSpace(entityType) && !ValidEntityTypes.Contains(entityType))
        {
            throw new AppException($"Invalid archive entity type '{entityType}'.", StatusCodes.Status400BadRequest);
        }

        var items = await _archiveRepository.GetArchivedRecordsAsync(entityType);
        return items.Select(r => r.ToDto());
    }

    public async Task ArchiveAsync(ArchiveItemRequestDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        if (!ValidEntityTypes.Contains(dto.EntityType))
        {
            throw new AppException($"Unsupported entity type '{dto.EntityType}'.", StatusCodes.Status400BadRequest);
        }

        // Clients cannot archive firm compliance records (they cannot access archive recovery).
        if (actorRole == Roles.Client)
        {
            throw new AppException("Clients cannot archive records. Please contact your compliance officer.", StatusCodes.Status403Forbidden);
        }

        if (dto.EntityType == "User" && dto.EntityId == actorUserId)
        {
            throw new AppException("You cannot archive your own active account.", StatusCodes.Status400BadRequest);
        }

        // Only SuperAdmin / Admin can archive Users or Clients
        if (dto.EntityType is "User" or "Client" && actorRole is not (Roles.SuperAdmin or Roles.Admin))
        {
            throw new AppException("Only SuperAdmin or Admin can archive user or client records.", StatusCodes.Status403Forbidden);
        }

        int? affectedClientId = null;

        // Object-level authorization checks
        if (dto.EntityType == "User")
        {
            var targetUser = await _userRepository.GetByIdAsync(dto.EntityId)
                ?? throw new AppException("User record not found or already archived.", StatusCodes.Status404NotFound);

            if (targetUser.RoleName == Roles.SuperAdmin && actorRole != Roles.SuperAdmin)
            {
                throw new AppException("Only a SuperAdmin can archive a SuperAdmin account.", StatusCodes.Status403Forbidden);
            }
        }
        else if (dto.EntityType == "TaxFiling")
        {
            var filing = await _taxFilingRepository.GetByIdAsync(dto.EntityId)
                ?? throw new AppException("Tax filing not found or already archived.", StatusCodes.Status404NotFound);
            await EnsureStaffCanModifyClientAsync(filing.ClientId, actorUserId, actorRole);
            affectedClientId = filing.ClientId;
        }
        else if (dto.EntityType == "ComplianceTask")
        {
            var task = await _taskRepository.GetByIdAsync(dto.EntityId)
                ?? throw new AppException("Compliance task not found or already archived.", StatusCodes.Status404NotFound);
            await EnsureStaffCanModifyClientAsync(task.ClientId, actorUserId, actorRole);
        }
        else if (dto.EntityType == "ClientDocument")
        {
            var doc = await _documentRepository.GetByIdAsync(dto.EntityId)
                ?? throw new AppException("Document not found or already archived.", StatusCodes.Status404NotFound);
            await EnsureStaffCanModifyClientAsync(doc.ClientId, actorUserId, actorRole);
        }

        string reason = string.IsNullOrWhiteSpace(dto.Reason) ? "Archived by user (recoverable)" : dto.Reason.Trim();
        bool archived = await _archiveRepository.ArchiveEntityAsync(dto.EntityType, dto.EntityId, actorUserId, reason);

        if (!archived)
        {
            throw new AppException("Record not found or already archived.", StatusCodes.Status404NotFound);
        }

        if (affectedClientId.HasValue)
        {
            await _clientRepository.RecalculateComplianceRateAsync(affectedClientId.Value);
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "ArchiveRecord",
            EntityName = dto.EntityType,
            EntityId = dto.EntityId.ToString(),
            Details = $"Archived {dto.EntityType} #{dto.EntityId}. Reason: {reason}."
        });

        await _notificationRepository.CreateForRolesAsync(
            new[] { Roles.SuperAdmin, Roles.Admin },
            $"Record Archived ({dto.EntityType})",
            $"{actorEmail} moved {dto.EntityType} #{dto.EntityId} to the Archive & Recovery Center.",
            "Archive");
    }

    public async Task RestoreAsync(RestoreItemRequestDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        if (!ValidEntityTypes.Contains(dto.EntityType))
        {
            throw new AppException($"Unsupported entity type '{dto.EntityType}'.", StatusCodes.Status400BadRequest);
        }

        bool restored = await _archiveRepository.RestoreEntityAsync(dto.EntityType, dto.EntityId);
        if (!restored)
        {
            throw new AppException("Archived record not found or already active.", StatusCodes.Status404NotFound);
        }

        if (dto.EntityType == "TaxFiling")
        {
            var filing = await _taxFilingRepository.GetByIdAsync(dto.EntityId);
            if (filing is not null)
            {
                await _clientRepository.RecalculateComplianceRateAsync(filing.ClientId);
            }
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "RestoreRecord",
            EntityName = dto.EntityType,
            EntityId = dto.EntityId.ToString(),
            Details = $"Restored {dto.EntityType} #{dto.EntityId} back to active status."
        });

        await _notificationRepository.CreateForRolesAsync(
            new[] { Roles.SuperAdmin, Roles.Admin },
            $"Record Restored ({dto.EntityType})",
            $"{actorEmail} restored {dto.EntityType} #{dto.EntityId} back to active status.",
            "Archive");
    }

    private async Task EnsureStaffCanModifyClientAsync(int clientId, int actorUserId, string actorRole)
    {
        if (actorRole != Roles.Staff)
        {
            return;
        }

        var client = await _clientRepository.GetByIdAsync(clientId);
        if (client is null || client.AssignedStaffId != actorUserId)
        {
            throw new AppException("You can only archive records belonging to your assigned clients.", StatusCodes.Status403Forbidden);
        }
    }
}
