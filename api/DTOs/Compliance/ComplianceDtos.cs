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
    [Required, Range(1, int.MaxValue)]
    public int ClientId { get; set; }

    [Required, Range(1, int.MaxValue)]
    public int TaxFormTypeId { get; set; }

    [Range(2000, 2100)]
    public int FiscalYear { get; set; } = DateTime.UtcNow.Year;

    [Required, StringLength(60)]
    public string PeriodLabel { get; set; } = string.Empty;

    [Required]
    public DateTime DueDate { get; set; }

    [Range(0, 999999999999)]
    public decimal TaxDueAmount { get; set; }

    [StringLength(40)]
    public string Status { get; set; } = "Upcoming";

    [StringLength(500)]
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

    [Required, StringLength(240)]
    public string FileName { get; set; } = string.Empty;

    [Required, StringLength(80)]
    public string Category { get; set; } = "Supporting Document";

    [Range(1, 26_214_400)]
    public long FileSizeBytes { get; set; } = 102400;

    [StringLength(120)]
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
