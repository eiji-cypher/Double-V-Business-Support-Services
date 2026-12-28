using System.ComponentModel.DataAnnotations;

namespace DoubleV.Api.DTOs.Clients;

public class ClientSummaryDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string TinNumber { get; set; } = string.Empty;
    public string RdoCode { get; set; } = string.Empty;
    public string? Industry { get; set; }
    public string? BusinessAddress { get; set; }
    public string? ContactPerson { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string TaxClassification { get; set; } = string.Empty;
    public int? AssignedStaffId { get; set; }
    public string? AssignedStaffName { get; set; }
    public int? AssignedAdminId { get; set; }
    public string? AssignedAdminName { get; set; }
    public decimal ComplianceRate { get; set; }
    public string Status { get; set; } = string.Empty;
    public int FiledCount { get; set; }
    public int UpcomingCount { get; set; }
    public int ActionRequiredCount { get; set; }
    public int OpenRequestsCount { get; set; }
}

public class AssignStaffDto
{
    public int? StaffUserId { get; set; }
}

public class UpdateClientDto
{
    [Required, StringLength(180)]
    public string CompanyName { get; set; } = string.Empty;

    [Required, StringLength(40)]
    public string TinNumber { get; set; } = string.Empty;

    [Required, StringLength(80)]
    public string RdoCode { get; set; } = string.Empty;

    [StringLength(120)]
    public string? Industry { get; set; }

    [StringLength(300)]
    public string? BusinessAddress { get; set; }

    [StringLength(120)]
    public string? ContactPerson { get; set; }

    [EmailAddress, StringLength(160)]
    public string? ContactEmail { get; set; }

    [StringLength(40)]
    public string? ContactPhone { get; set; }

    [Required, StringLength(60)]
    public string TaxClassification { get; set; } = "VAT Registered";

    public int? AssignedStaffId { get; set; }
    public int? AssignedAdminId { get; set; }

    [Range(0, 100)]
    public decimal ComplianceRate { get; set; }

    [Required, StringLength(40)]
    public string Status { get; set; } = "Active";
}
