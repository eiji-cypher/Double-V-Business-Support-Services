namespace DoubleV.Api.Common.Constants;

public static class ComplianceStatuses
{
    public const string Filed = "Filed";
    public const string Upcoming = "Upcoming";
    public const string Scheduled = "Scheduled";
    public const string InReview = "In Review";
    public const string ActionRequired = "Action Required";
    public const string Overdue = "Overdue";
    public const string Due = "Due";

    public static readonly HashSet<string> ValidFilingStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        Filed, Upcoming, Scheduled, InReview, ActionRequired, Overdue
    };

    public static readonly HashSet<string> ValidDocumentStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "Submitted", "Verified", "Action Required", "Rejected"
    };

    public static readonly HashSet<string> ValidTaskPriorities = new(StringComparer.OrdinalIgnoreCase)
    {
        "Low", "Medium", "High"
    };

    public static readonly HashSet<string> ValidClientStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "Onboarding", "Active", "At Risk", "Inactive"
    };

    public static readonly HashSet<string> AllowedDocumentExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf", ".xlsx", ".xls", ".csv", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".zip"
    };
}
