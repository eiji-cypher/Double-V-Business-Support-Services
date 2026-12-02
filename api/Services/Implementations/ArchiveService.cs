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
    private readonly IArchiveRepository _archiveRepository;
    private readonly IAuditLogRepository _auditLogRepository;
    private readonly INotificationRepository _notificationRepository;

    public ArchiveService(
        IArchiveRepository archiveRepository,
        IAuditLogRepository auditLogRepository,
        INotificationRepository notificationRepository)
    {
        _archiveRepository = archiveRepository;
        _auditLogRepository = auditLogRepository;
        _notificationRepository = notificationRepository;
    }

    public async Task<IEnumerable<ArchivedRecordDto>> GetArchivedAsync(string? entityType = null)
    {
        var items = await _archiveRepository.GetArchivedRecordsAsync(entityType);
        return items.Select(r => r.ToDto());
    }

    public async Task ArchiveAsync(ArchiveItemRequestDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        if (dto.EntityType == "User" && dto.EntityId == actorUserId)
        {
            throw new AppException("You cannot archive your own active account.", StatusCodes.Status400BadRequest);
        }

        // Only SuperAdmin / Admin can archive Users or Clients
        if (dto.EntityType is "User" or "Client" && actorRole is not (Roles.SuperAdmin or Roles.Admin))
        {
            throw new AppException("Only SuperAdmin or Admin can archive user or client records.", StatusCodes.Status403Forbidden);
        }

        // Only Staff and above can archive TaxFilings
        if (dto.EntityType == "TaxFiling" && actorRole == Roles.Client)
        {
            throw new AppException("Clients cannot archive tax filings. Contact your tax team.", StatusCodes.Status403Forbidden);
        }

        bool archived = await _archiveRepository.ArchiveEntityAsync(
            dto.EntityType,
            dto.EntityId,
            actorUserId,
            string.IsNullOrWhiteSpace(dto.Reason) ? "Archived by user (recoverable)" : dto.Reason.Trim());

        if (!archived)
        {
            throw new AppException("Record not found or already archived.", StatusCodes.Status404NotFound);
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "ArchiveRecord",
            EntityName = dto.EntityType,
            EntityId = dto.EntityId.ToString(),
            Details = $"Safely archived {dto.EntityType} #{dto.EntityId}. Reason: {dto.Reason ?? "Not specified"}."
        });

        await _notificationRepository.CreateForRolesAsync(
            new[] { Roles.SuperAdmin, Roles.Admin },
            $"Record Archived ({dto.EntityType})",
            $"{actorEmail} moved {dto.EntityType} #{dto.EntityId} to the Archive & Recovery Center. It can be restored anytime.",
            "Archive");
    }

    public async Task RestoreAsync(RestoreItemRequestDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        bool restored = await _archiveRepository.RestoreEntityAsync(dto.EntityType, dto.EntityId);
        if (!restored)
        {
            throw new AppException("Archived record not found or already active.", StatusCodes.Status404NotFound);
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
            $"{actorEmail} reverted the archival of {dto.EntityType} #{dto.EntityId}. The record is active again.",
            "Archive");
    }
}
