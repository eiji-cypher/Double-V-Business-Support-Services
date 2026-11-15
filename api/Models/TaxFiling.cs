namespace DoubleV.Api.Models;

public class TaxFiling
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string TinNumber { get; set; } = string.Empty;
    public int TaxFormTypeId { get; set; }
    public string FormCode { get; set; } = string.Empty;
    public string FormName { get; set; } = string.Empty;
    public string Frequency { get; set; } = string.Empty;
    public int FiscalYear { get; set; }
    public string PeriodLabel { get; set; } = string.Empty;
    public DateTime DueDate { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public string Status { get; set; } = "Upcoming";
    public string? ReferenceNumber { get; set; }
    public decimal TaxDueAmount { get; set; }
    public int? PreparedByUserId { get; set; }
    public string? PreparedByName { get; set; }
    public int? ApprovedByUserId { get; set; }
    public string? ApprovedByName { get; set; }
    public string? Remarks { get; set; }
    public DateTime UpdatedAt { get; set; }
}
