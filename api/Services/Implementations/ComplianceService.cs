using DoubleV.Api.Common.Constants;
using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.Mappings;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class ComplianceService : IComplianceService
{
    private readonly IClientRepository _clientRepository;
    private readonly ITaxFilingRepository _filingRepository;
    private readonly ITaskRepository _taskRepository;
    private readonly IDocumentRepository _documentRepository;
    private readonly IAuditLogRepository _auditLogRepository;

    public ComplianceService(
        IClientRepository clientRepository,
        ITaxFilingRepository filingRepository,
        ITaskRepository taskRepository,
        IDocumentRepository documentRepository,
        IAuditLogRepository auditLogRepository)
    {
        _clientRepository = clientRepository;
        _filingRepository = filingRepository;
        _taskRepository = taskRepository;
        _documentRepository = documentRepository;
        _auditLogRepository = auditLogRepository;
    }

    public async Task<IEnumerable<TaxFilingDto>> GetFilingsAsync(int userId, string role, int? fiscalYear = null, string? status = null)
    {
        if (role == Roles.Client)
        {
            var client = await _clientRepository.GetByUserIdAsync(userId)
                ?? throw new AppException("Client profile not found.", StatusCodes.Status404NotFound);
            var clientFilings = await _filingRepository.GetByClientAsync(client.Id, fiscalYear);
            if (!string.IsNullOrWhiteSpace(status))
                clientFilings = clientFilings.Where(f => f.Status.Equals(status, StringComparison.OrdinalIgnoreCase));
            return clientFilings.Select(f => f.ToDto());
        }

        if (role == Roles.Staff)
        {
            var staffFilings = await _filingRepository.GetByAssignedStaffAsync(userId, fiscalYear);
            if (!string.IsNullOrWhiteSpace(status))
                staffFilings = staffFilings.Where(f => f.Status.Equals(status, StringComparison.OrdinalIgnoreCase));
            return staffFilings.Select(f => f.ToDto());
        }

        var allFilings = await _filingRepository.GetAllAsync(fiscalYear, status);
        return allFilings.Select(f => f.ToDto());
    }

    public async Task<TaxFilingDto> CreateFilingAsync(CreateTaxFilingDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var id = await _filingRepository.CreateAsync(new TaxFiling
        {
            ClientId = dto.ClientId,
            TaxFormTypeId = dto.TaxFormTypeId,
            FiscalYear = dto.FiscalYear,
            PeriodLabel = dto.PeriodLabel,
            DueDate = dto.DueDate,
            Status = dto.Status,
            TaxDueAmount = dto.TaxDueAmount,
            PreparedByUserId = actorUserId,
            Remarks = dto.Remarks
        });

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "CreateFiling",
            EntityName = "TaxFilings",
            EntityId = id.ToString(),
            Details = $"Created tax filing schedule for Client #{dto.ClientId}, period {dto.PeriodLabel}."
        });

        var created = await _filingRepository.GetByIdAsync(id)
            ?? throw new AppException("Created filing could not be retrieved.", StatusCodes.Status500InternalServerError);
        return created.ToDto();
    }

    public async Task<TaxFilingDto> UpdateFilingStatusAsync(int filingId, UpdateFilingStatusDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var existing = await _filingRepository.GetByIdAsync(filingId)
            ?? throw new AppException("Tax filing not found.", StatusCodes.Status404NotFound);

        int? approverId = dto.Status == ComplianceStatuses.Filed ? actorUserId : null;
        await _filingRepository.UpdateStatusAsync(filingId, dto.Status, dto.ReferenceNumber, dto.Remarks, approverId);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "UpdateFilingStatus",
            EntityName = "TaxFilings",
            EntityId = filingId.ToString(),
            Details = $"Updated {existing.FormCode} ({existing.CompanyName}) status from '{existing.Status}' to '{dto.Status}'."
        });

        var updated = await _filingRepository.GetByIdAsync(filingId);
        return updated!.ToDto();
    }

    public async Task<IEnumerable<TaxFormTypeDto>> GetTaxFormTypesAsync()
    {
        var forms = await _filingRepository.GetTaxFormTypesAsync();
        return forms.Select(f => f.ToDto());
    }

    public async Task<IEnumerable<ComplianceTaskDto>> GetTasksAsync(int userId, string role)
    {
        if (role == Roles.Client)
        {
            var client = await _clientRepository.GetByUserIdAsync(userId)
                ?? throw new AppException("Client profile not found.", StatusCodes.Status404NotFound);
            return (await _taskRepository.GetByClientAsync(client.Id)).Select(t => t.ToDto());
        }

        if (role == Roles.Staff)
        {
            return (await _taskRepository.GetByAssignedStaffAsync(userId)).Select(t => t.ToDto());
        }

        return (await _taskRepository.GetAllAsync()).Select(t => t.ToDto());
    }

    public async Task<ComplianceTaskDto> CreateTaskAsync(CreateTaskDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var id = await _taskRepository.CreateAsync(new ComplianceTask
        {
            ClientId = dto.ClientId,
            Title = dto.Title,
            Description = dto.Description,
            Category = dto.Category,
            Priority = dto.Priority,
            Status = "Open",
            DueDate = dto.DueDate,
            AssignedToUserId = dto.AssignedToUserId,
            CreatedByUserId = actorUserId
        });

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "CreateTask",
            EntityName = "ComplianceTasks",
            EntityId = id.ToString(),
            Details = $"Created task '{dto.Title}' for Client #{dto.ClientId}."
        });

        var created = await _taskRepository.GetByIdAsync(id);
        return created!.ToDto();
    }

    public async Task<ComplianceTaskDto> ToggleTaskCompletionAsync(int taskId, bool isCompleted, int actorUserId, string actorEmail, string actorRole)
    {
        var existing = await _taskRepository.GetByIdAsync(taskId)
            ?? throw new AppException("Compliance task not found.", StatusCodes.Status404NotFound);

        await _taskRepository.ToggleCompletionAsync(taskId, isCompleted);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = isCompleted ? "CompleteTask" : "ReopenTask",
            EntityName = "ComplianceTasks",
            EntityId = taskId.ToString(),
            Details = $"Marked task '{existing.Title}' as {(isCompleted ? "Completed" : "Open")}."
        });

        var updated = await _taskRepository.GetByIdAsync(taskId);
        return updated!.ToDto();
    }

    public async Task<IEnumerable<ClientDocumentDto>> GetDocumentsAsync(int userId, string role)
    {
        if (role == Roles.Client)
        {
            var client = await _clientRepository.GetByUserIdAsync(userId)
                ?? throw new AppException("Client profile not found.", StatusCodes.Status404NotFound);
            return (await _documentRepository.GetByClientAsync(client.Id)).Select(d => d.ToDto());
        }

        if (role == Roles.Staff)
        {
            return (await _documentRepository.GetByAssignedStaffAsync(userId)).Select(d => d.ToDto());
        }

        return (await _documentRepository.GetAllAsync()).Select(d => d.ToDto());
    }

    public async Task<ClientDocumentDto> UploadDocumentRecordAsync(CreateDocumentRecordDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        int clientId;
        if (actorRole == Roles.Client)
        {
            var client = await _clientRepository.GetByUserIdAsync(actorUserId)
                ?? throw new AppException("Client profile not found.", StatusCodes.Status404NotFound);
            clientId = client.Id;
        }
        else if (dto.ClientId.HasValue)
        {
            clientId = dto.ClientId.Value;
        }
        else
        {
            throw new AppException("ClientId is required.", StatusCodes.Status400BadRequest);
        }

        var safeFileName = Path.GetFileName(dto.FileName);
        var id = await _documentRepository.CreateAsync(new ClientDocument
        {
            ClientId = clientId,
            TaxFilingId = dto.TaxFilingId,
            FileName = safeFileName,
            StoredPath = $"/uploads/{DateTime.UtcNow:yyyyMMddHHmmss}_{safeFileName}",
            Category = dto.Category,
            FileSizeBytes = dto.FileSizeBytes,
            MimeType = dto.MimeType,
            Status = "Submitted",
            UploadedByUserId = actorUserId
        });

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "UploadDocument",
            EntityName = "ClientDocuments",
            EntityId = id.ToString(),
            Details = $"Uploaded document '{safeFileName}' ({dto.Category})."
        });

        var docs = await _documentRepository.GetByClientAsync(clientId);
        return docs.First(d => d.Id == id).ToDto();
    }

    public async Task UpdateDocumentStatusAsync(int documentId, string status, int actorUserId, string actorEmail, string actorRole)
    {
        await _documentRepository.UpdateStatusAsync(documentId, status);
        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "ReviewDocument",
            EntityName = "ClientDocuments",
            EntityId = documentId.ToString(),
            Details = $"Updated document status to '{status}'."
        });
    }
}
