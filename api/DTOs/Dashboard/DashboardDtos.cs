using DoubleV.Api.DTOs.Clients;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.DTOs.Users;

namespace DoubleV.Api.DTOs.Dashboard;

public class ClientDashboardDto
{
    public ClientSummaryDto Client { get; set; } = new();
    public int FiscalYear { get; set; }
    public decimal ComplianceRate { get; set; }
    public int FiledReturnsYtd { get; set; }
    public int UpcomingFilingsCount { get; set; }
    public int ActionRequiredCount { get; set; }
    public int OpenRequestsCount { get; set; }
    public List<TimelineItemDto> Timeline { get; set; } = new();
    public List<TaxFilingDto> UpcomingDeadlines { get; set; } = new();
    public List<ComplianceTaskDto> MyTasks { get; set; } = new();
    public List<TaxFilingDto> RecentSubmissions { get; set; } = new();
}

public class StaffDashboardDto
{
    public int AssignedClientsCount { get; set; }
    public int PendingFilingsCount { get; set; }
    public int ActionRequiredCount { get; set; }
    public int OpenTasksCount { get; set; }
    public int DocumentsToReviewCount { get; set; }
    public List<ClientSummaryDto> AssignedClients { get; set; } = new();
    public List<TaxFilingDto> WorkQueueFilings { get; set; } = new();
    public List<ComplianceTaskDto> ActiveTasks { get; set; } = new();
    public List<ClientDocumentDto> RecentDocuments { get; set; } = new();
}

public class AdminDashboardDto
{
    public int TotalClients { get; set; }
    public decimal AverageComplianceRate { get; set; }
    public int TotalFiledReturns { get; set; }
    public int PendingFilings { get; set; }
    public int ActionRequiredFilings { get; set; }
    public int OpenClientRequests { get; set; }
    public List<ClientSummaryDto> Clients { get; set; } = new();
    public List<TaxFilingDto> ApprovalQueue { get; set; } = new();
    public List<ComplianceTaskDto> EscalatedTasks { get; set; } = new();
    public List<UserSummaryDto> StaffMembers { get; set; } = new();
}

public class SuperAdminDashboardDto
{
    public int TotalUsers { get; set; }
    public int ActiveUsers { get; set; }
    public int TotalClients { get; set; }
    public decimal AverageComplianceRate { get; set; }
    public int TotalFiledReturns { get; set; }
    public int ActionRequiredFilings { get; set; }
    public Dictionary<string, int> RoleDistribution { get; set; } = new();
    public List<UserSummaryDto> Users { get; set; } = new();
    public List<TaxFormTypeDto> TaxFormCatalog { get; set; } = new();
    public List<AuditLogDto> RecentAuditLogs { get; set; } = new();
}
