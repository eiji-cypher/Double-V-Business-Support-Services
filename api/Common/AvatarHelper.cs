namespace DoubleV.Api.Common;

public static class AvatarHelper
{
    public static string BuildInitials(string? fullName, string fallback = "DV")
    {
        if (string.IsNullOrWhiteSpace(fullName))
        {
            return fallback;
        }

        var initials = string.Concat(fullName
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Take(2)
            .Select(part => char.ToUpperInvariant(part[0])));

        return string.IsNullOrWhiteSpace(initials) ? fallback : initials;
    }
}

