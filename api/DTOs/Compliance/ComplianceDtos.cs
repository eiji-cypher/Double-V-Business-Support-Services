using System.ComponentModel.DataAnnotations;

namespace DoubleV.Api.DTOs.Compliance;

public class TimelineItemDto
{
    public int Id { get; set; }
    public int MonthNumber { get; set; }
    public string MonthLabel { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? DueLabel { get; set; }
}

public class TaxFormTypeDto
{
    public int Id { get; set; }
    public string FormCode { get; set; } = string.Empty;
    public string FormName { get; set; } = string.Empty;
    public string Frequency { get; set; } = string.Empty;
    public int DefaultDueDay { get; set; }
    public string? Description { get; set; }
    public bool IsActive { get; set; }
}

public class TaxFilingDto
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string FormCode { get; set; } = string.Empty;
    public string FormName { get; set; } = string.Empty;
    public string DisplayTitle { get; set; } = string.Empty;
    public int FiscalYear { get; set; }
    public string PeriodLabel { get; set; } = string.Empty;
    public DateTime DueDate { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
    public decimal TaxDueAmount { get; set; }
    public string? PreparedByName { get; set; }
    public string? ApprovedByName { get; set; }
    public string? Remarks { get; set; }
}

public class CreateTaxFilingDto
{
    [Required]
    public int ClientId { get; set; }

    [Required]
    public int TaxFormTypeId { get; set; }

    public int FiscalYear { get; set; } = 2026;

    [Required]
    public string PeriodLabel { get; set; } = string.Empty;

    [Required]
    public DateTime DueDate { get; set; }

    public decimal TaxDueAmount { get; set; }
    public string Status { get; set; } = "Upcoming";
    public string? Remarks { get; set; }
}

public class UpdateFilingStatusDto
{
    [Required]
    public string Status { get; set; } = string.Empty;

    public string? ReferenceNumber { get; set; }
    public string? Remarks { get; set; }
}

public class ComplianceTaskDto
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime DueDate { get; set; }
    public string? AssignedToName { get; set; }
    public bool IsCompleted { get; set; }
    public DateTime? CompletedAt { get; set; }
}

public class CreateTaskDto
{
    [Required]
    public int ClientId { get; set; }

    [Required]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }
    public string Category { get; set; } = "Document Request";
    public string Priority { get; set; } = "Medium";

    [Required]
    public DateTime DueDate { get; set; }

    public int? AssignedToUserId { get; set; }
}

public class ClientDocumentDto
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public int? TaxFilingId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? UploadedByName { get; set; }
    public DateTime UploadedAt { get; set; }
}

public class CreateDocumentRecordDto
{
    public int? ClientId { get; set; }
    public int? TaxFilingId { get; set; }

    [Required]
    public string FileName { get; set; } = string.Empty;

    [Required]
    public string Category { get; set; } = "Supporting Document";

    public long FileSizeBytes { get; set; } = 102400;
    public string? MimeType { get; set; } = "application/pdf";
}

public class AuditLogDto
{
    public long Id { get; set; }
    public string? UserEmail { get; set; }
    public string? UserRole { get; set; }
    public string Action { get; set; } = string.Empty;
    public string EntityName { get; set; } = string.Empty;
    public string? EntityId { get; set; }
    public string? Details { get; set; }
    public string? IpAddress { get; set; }
    public DateTime CreatedAt { get; set; }
}
