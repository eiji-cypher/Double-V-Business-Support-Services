namespace DoubleV.Api.Common.Constants;

public static class Roles
{
    public const string SuperAdmin = "SuperAdmin";
    public const string Admin = "Admin";
    public const string Staff = "Staff";
    public const string Client = "Client";

    public const string AdminOrSuperAdmin = $"{SuperAdmin},{Admin}";
    public const string StaffAndAbove = $"{SuperAdmin},{Admin},{Staff}";
    public const string AllRoles = $"{SuperAdmin},{Admin},{Staff},{Client}";
}
