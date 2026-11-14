namespace DoubleV.Api.Models;

public class ComplianceTimelineItem
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public int FiscalYear { get; set; }
    public int MonthNumber { get; set; }
    public string MonthLabel { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? DueLabel { get; set; }
}
