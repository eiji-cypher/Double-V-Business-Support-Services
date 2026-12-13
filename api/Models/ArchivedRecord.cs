namespace DoubleV.Api.Models;

public class ArchivedRecord
{
    public string EntityType { get; set; } = string.Empty;
    public int EntityId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public DateTime? ArchivedAt { get; set; }
    public string? ArchivedByName { get; set; }
    public string? ArchiveReason { get; set; }
}
