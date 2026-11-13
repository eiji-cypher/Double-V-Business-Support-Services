namespace DoubleV.Api.Models;

public class ComplianceTask
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Category { get; set; } = "Document Request";
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "Open";
    public DateTime DueDate { get; set; }
    public int? AssignedToUserId { get; set; }
    public string? AssignedToName { get; set; }
    public int? CreatedByUserId { get; set; }
    public bool IsCompleted { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}
