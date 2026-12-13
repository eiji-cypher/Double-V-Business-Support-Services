using DoubleV.Api.DTOs.Compliance;

namespace DoubleV.Api.Services.Interfaces;

public interface IComplianceService
{
    Task<IEnumerable<TaxFilingDto>> GetFilingsAsync(int userId, string role, int? fiscalYear = null, string? status = null);
    Task<TaxFilingDto> CreateFilingAsync(CreateTaxFilingDto dto, int actorUserId, string actorEmail, string actorRole);
    Task<TaxFilingDto> UpdateFilingStatusAsync(int filingId, UpdateFilingStatusDto dto, int actorUserId, string actorEmail, string actorRole);
    Task<IEnumerable<TaxFormTypeDto>> GetTaxFormTypesAsync();

    Task<IEnumerable<ComplianceTaskDto>> GetTasksAsync(int userId, string role);
    Task<ComplianceTaskDto> CreateTaskAsync(CreateTaskDto dto, int actorUserId, string actorEmail, string actorRole);
    Task<ComplianceTaskDto> ToggleTaskCompletionAsync(int taskId, bool isCompleted, int actorUserId, string actorEmail, string actorRole);

    Task<IEnumerable<ClientDocumentDto>> GetDocumentsAsync(int userId, string role);
    Task<ClientDocumentDto> UploadDocumentRecordAsync(CreateDocumentRecordDto dto, int actorUserId, string actorEmail, string actorRole);
    Task UpdateDocumentStatusAsync(int documentId, string status, int actorUserId, string actorEmail, string actorRole);
}
