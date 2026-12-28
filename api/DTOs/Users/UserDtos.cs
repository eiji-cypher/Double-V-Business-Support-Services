using System.ComponentModel.DataAnnotations;

namespace DoubleV.Api.DTOs.Users;

public class UserSummaryDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Department { get; set; }
    public string AvatarInitials { get; set; } = "DV";
    public bool IsActive { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateUserDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string Role { get; set; } = "Staff";

    public string? Phone { get; set; }
    public string? Department { get; set; }
    public string? CompanyName { get; set; }
    public string? TinNumber { get; set; }
    public string? RdoCode { get; set; }
}

public class ToggleUserStatusDto
{
    public bool IsActive { get; set; }
}

public class UpdateUserDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string Role { get; set; } = "Staff";

    public string? Phone { get; set; }
    public string? Department { get; set; }
    public bool IsActive { get; set; } = true;

    [MinLength(6), StringLength(128)]
    public string? NewPassword { get; set; }
}
