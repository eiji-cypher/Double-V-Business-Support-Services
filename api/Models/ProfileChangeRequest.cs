namespace DoubleV.Api.Models;

public class ProfileChangeRequest
{
    public int Id { get; set; }
    public int RequesterUserId { get; set; }
    public string RequesterName { get; set; } = string.Empty;
    public string RequesterEmail { get; set; } = string.Empty;
    public string RequesterRole { get; set; } = string.Empty;
    public int? TargetClientId { get; set; }
    public string? CompanyName { get; set; }
    public string CurrentValuesJson { get; set; } = "{}";
    public string ProposedValuesJson { get; set; } = "{}";
    public string Status { get; set; } = "Pending";
    public int? ReviewerUserId { get; set; }
    public string? ReviewerName { get; set; }
    public string? ReviewNotes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
}
