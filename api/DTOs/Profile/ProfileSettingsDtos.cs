using System.ComponentModel.DataAnnotations;
using DoubleV.Api.DTOs.Clients;
using DoubleV.Api.DTOs.Users;

namespace DoubleV.Api.DTOs.Profile;

public class UpdateMyProfileDto
{
    [Required]
    public string FullName { get; set; } = string.Empty;

    public string? Phone { get; set; }
    public string? Department { get; set; }

    // Client-specific optional fields
    public string? CompanyName { get; set; }
    public string? RdoCode { get; set; }
    public string? Industry { get; set; }
    public string? BusinessAddress { get; set; }
    public string? ContactPerson { get; set; }
    public string? ContactPhone { get; set; }
}

public class ProfileChangeRequestDto
{
    public int Id { get; set; }
    public int RequesterUserId { get; set; }
    public string RequesterName { get; set; } = string.Empty;
    public string RequesterEmail { get; set; } = string.Empty;
    public string RequesterRole { get; set; } = string.Empty;
    public int? TargetClientId { get; set; }
    public string? CompanyName { get; set; }
    public Dictionary<string, string?> CurrentValues { get; set; } = new();
    public Dictionary<string, string?> ProposedValues { get; set; } = new();
    public string Status { get; set; } = string.Empty;
    public string? ReviewerName { get; set; }
    public string? ReviewNotes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
}

public class MySettingsDto
{
    public UserSummaryDto User { get; set; } = new();
    public ClientSummaryDto? Client { get; set; }
    public bool RequiresAdminApproval { get; set; }
    public List<ProfileChangeRequestDto> MyChangeRequests { get; set; } = new();
}

public class ProfileUpdateResultDto
{
    public bool AppliedImmediately { get; set; }
    public string StatusMessage { get; set; } = string.Empty;
    public ProfileChangeRequestDto? ChangeRequest { get; set; }
}

public class ReviewChangeRequestDto
{
    public bool Approve { get; set; }
    public string? ReviewNotes { get; set; }
}
