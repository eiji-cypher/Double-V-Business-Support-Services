using System.ComponentModel.DataAnnotations;

namespace DoubleV.Api.DTOs.Archive;

public class ArchiveItemRequestDto
{
    [Required]
    public string EntityType { get; set; } = string.Empty; // User | Client | TaxFiling | ComplianceTask | ClientDocument

    [Required]
    public int EntityId { get; set; }

    public string? Reason { get; set; }
}

public class RestoreItemRequestDto
{
    [Required]
    public string EntityType { get; set; } = string.Empty;

    [Required]
    public int EntityId { get; set; }
}

public class ArchivedRecordDto
{
    public string EntityType { get; set; } = string.Empty;
    public int EntityId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public DateTime? ArchivedAt { get; set; }
    public string? ArchivedByName { get; set; }
    public string? ArchiveReason { get; set; }
}
