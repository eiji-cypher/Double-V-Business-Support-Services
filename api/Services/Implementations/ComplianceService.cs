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
    private const long MaxDocumentBytes = 26_214_400; // 25 MB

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
        await EnsureClientAccessAsync(dto.ClientId, actorUserId, actorRole);

        if (!await _filingRepository.TaxFormTypeExistsAsync(dto.TaxFormTypeId))
        {
            throw new AppException("Selected BIR tax form type does not exist.", StatusCodes.Status400BadRequest);
        }

        string status = string.IsNullOrWhiteSpace(dto.Status) ? ComplianceStatuses.Upcoming : dto.Status.Trim();
        if (!ComplianceStatuses.ValidFilingStatuses.Contains(status))
        {
            throw new AppException($"Invalid filing status '{status}'.", StatusCodes.Status400BadRequest);
        }

        if (status.Equals(ComplianceStatuses.Filed, StringComparison.OrdinalIgnoreCase) && actorRole == Roles.Staff)
        {
            throw new AppException("Only Admin or SuperAdmin can mark a filing as Filed.", StatusCodes.Status403Forbidden);
        }

        var id = await _filingRepository.CreateAsync(new TaxFiling
        {
            ClientId = dto.ClientId,
            TaxFormTypeId = dto.TaxFormTypeId,
            FiscalYear = dto.FiscalYear,
            PeriodLabel = dto.PeriodLabel.Trim(),
            DueDate = dto.DueDate,
            Status = status,
            TaxDueAmount = dto.TaxDueAmount,
            PreparedByUserId = actorUserId,
            Remarks = dto.Remarks?.Trim()
        });

        await _clientRepository.RecalculateComplianceRateAsync(dto.ClientId);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "CreateFiling",
            EntityName = "TaxFilings",
            EntityId = id.ToString(),
            Details = $"Scheduled tax filing for Client #{dto.ClientId}, period {dto.PeriodLabel.Trim()}."
        });

        var created = await _filingRepository.GetByIdAsync(id)
            ?? throw new AppException("Created filing could not be retrieved.", StatusCodes.Status500InternalServerError);
        return created.ToDto();
    }

    public async Task<TaxFilingDto> UpdateFilingStatusAsync(int filingId, UpdateFilingStatusDto dto, int actorUserId, string actorEmail, string actorRole)
    {
        var existing = await _filingRepository.GetByIdAsync(filingId)
            ?? throw new AppException("Tax filing not found.", StatusCodes.Status404NotFound);

        await EnsureClientAccessAsync(existing.ClientId, actorUserId, actorRole);

        string status = dto.Status.Trim();
        if (!ComplianceStatuses.ValidFilingStatuses.Contains(status))
        {
            throw new AppException($"Invalid filing status '{status}'.", StatusCodes.Status400BadRequest);
        }

        if (status.Equals(ComplianceStatuses.Filed, StringComparison.OrdinalIgnoreCase) && actorRole == Roles.Staff)
        {
            throw new AppException("Only Admin or SuperAdmin can approve and mark a return as Filed.", StatusCodes.Status403Forbidden);
        }

        int? approverId = status.Equals(ComplianceStatuses.Filed, StringComparison.OrdinalIgnoreCase) ? actorUserId : null;
        bool updatedRow = await _filingRepository.UpdateStatusAsync(filingId, status, dto.ReferenceNumber?.Trim(), dto.Remarks?.Trim(), approverId);
        if (!updatedRow)
        {
            throw new AppException("Tax filing not found.", StatusCodes.Status404NotFound);
        }

        await _clientRepository.RecalculateComplianceRateAsync(existing.ClientId);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "UpdateFilingStatus",
            EntityName = "TaxFilings",
            EntityId = filingId.ToString(),
            Details = $"Updated {existing.FormCode} ({existing.CompanyName}) status from '{existing.Status}' to '{status}'."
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
        await EnsureClientAccessAsync(dto.ClientId, actorUserId, actorRole);

        string priority = string.IsNullOrWhiteSpace(dto.Priority) ? "Medium" : dto.Priority.Trim();
        if (!ComplianceStatuses.ValidTaskPriorities.Contains(priority))
        {
            throw new AppException($"Invalid task priority '{priority}'.", StatusCodes.Status400BadRequest);
        }

        var id = await _taskRepository.CreateAsync(new ComplianceTask
        {
            ClientId = dto.ClientId,
            Title = dto.Title.Trim(),
            Description = dto.Description?.Trim(),
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Document Request" : dto.Category.Trim(),
            Priority = priority,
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
            Details = $"Created task '{dto.Title.Trim()}' for Client #{dto.ClientId}."
        });

        var created = await _taskRepository.GetByIdAsync(id);
        return created!.ToDto();
    }

    public async Task<ComplianceTaskDto> ToggleTaskCompletionAsync(int taskId, bool isCompleted, int actorUserId, string actorEmail, string actorRole)
    {
        var existing = await _taskRepository.GetByIdAsync(taskId)
            ?? throw new AppException("Compliance task not found.", StatusCodes.Status404NotFound);

        await EnsureClientAccessAsync(existing.ClientId, actorUserId, actorRole);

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
            await EnsureClientAccessAsync(dto.ClientId.Value, actorUserId, actorRole);
            clientId = dto.ClientId.Value;
        }
        else
        {
            throw new AppException("ClientId is required.", StatusCodes.Status400BadRequest);
        }

        if (dto.TaxFilingId.HasValue)
        {
            var filing = await _filingRepository.GetByIdAsync(dto.TaxFilingId.Value)
                ?? throw new AppException("Referenced tax filing not found.", StatusCodes.Status404NotFound);
            if (filing.ClientId != clientId)
            {
                throw new AppException("Tax filing does not belong to this client.", StatusCodes.Status403Forbidden);
            }
        }

        var safeFileName = Path.GetFileName(dto.FileName.Trim());
        if (string.IsNullOrWhiteSpace(safeFileName))
        {
            throw new AppException("A valid file name is required.", StatusCodes.Status400BadRequest);
        }

        var ext = Path.GetExtension(safeFileName);
        if (string.IsNullOrWhiteSpace(ext) || !ComplianceStatuses.AllowedDocumentExtensions.Contains(ext))
        {
            throw new AppException(
                "Unsupported file type. Allowed formats: PDF, Excel, CSV, Word, PNG, JPG, and ZIP.",
                StatusCodes.Status400BadRequest);
        }

        if (dto.FileSizeBytes <= 0 || dto.FileSizeBytes > MaxDocumentBytes)
        {
            throw new AppException("File size must be between 1 byte and 25 MB.", StatusCodes.Status400BadRequest);
        }

        var id = await _documentRepository.CreateAsync(new ClientDocument
        {
            ClientId = clientId,
            TaxFilingId = dto.TaxFilingId,
            FileName = safeFileName,
            StoredPath = $"/uploads/{DateTime.UtcNow:yyyyMMddHHmmss}_{safeFileName}",
            Category = dto.Category.Trim(),
            FileSizeBytes = dto.FileSizeBytes,
            MimeType = string.IsNullOrWhiteSpace(dto.MimeType) ? "application/octet-stream" : dto.MimeType.Trim(),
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
            Details = $"Uploaded document '{safeFileName}' ({dto.Category.Trim()})."
        });

        var created = await _documentRepository.GetByIdAsync(id)
            ?? throw new AppException("Uploaded document could not be retrieved.", StatusCodes.Status500InternalServerError);
        return created.ToDto();
    }

    public async Task UpdateDocumentStatusAsync(int documentId, string status, int actorUserId, string actorEmail, string actorRole)
    {
        if (string.IsNullOrWhiteSpace(status) || !ComplianceStatuses.ValidDocumentStatuses.Contains(status.Trim()))
        {
            throw new AppException($"Invalid document status '{status}'.", StatusCodes.Status400BadRequest);
        }

        var existing = await _documentRepository.GetByIdAsync(documentId)
            ?? throw new AppException("Document not found.", StatusCodes.Status404NotFound);

        await EnsureClientAccessAsync(existing.ClientId, actorUserId, actorRole);

        string normalizedStatus = status.Trim();
        bool updated = await _documentRepository.UpdateStatusAsync(documentId, normalizedStatus);
        if (!updated)
        {
            throw new AppException("Document not found.", StatusCodes.Status404NotFound);
        }

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = actorUserId,
            UserEmail = actorEmail,
            UserRole = actorRole,
            Action = "ReviewDocument",
            EntityName = "ClientDocuments",
            EntityId = documentId.ToString(),
            Details = $"Updated document '{existing.FileName}' status to '{normalizedStatus}'."
        });
    }

    private async Task EnsureClientAccessAsync(int clientId, int actorUserId, string actorRole)
    {
        var client = await _clientRepository.GetByIdAsync(clientId)
            ?? throw new AppException("Client organization not found.", StatusCodes.Status404NotFound);

        if (actorRole == Roles.Client && client.UserId != actorUserId)
        {
            throw new AppException("You do not have permission to access another client's records.", StatusCodes.Status403Forbidden);
        }

        if (actorRole == Roles.Staff && client.AssignedStaffId != actorUserId)
        {
            throw new AppException("You can only modify records for clients assigned to you.", StatusCodes.Status403Forbidden);
        }
    }
}
