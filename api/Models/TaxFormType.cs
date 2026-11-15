namespace DoubleV.Api.Models;

public class TaxFormType
{
    public int Id { get; set; }
    public string FormCode { get; set; } = string.Empty;
    public string FormName { get; set; } = string.Empty;
    public string Frequency { get; set; } = string.Empty;
    public int DefaultDueDay { get; set; }
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}
