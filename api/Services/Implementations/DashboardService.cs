using DoubleV.Api.Common.Constants;
using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.DTOs.Dashboard;
using DoubleV.Api.Mappings;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class DashboardService : IDashboardService
{
    private readonly IClientRepository _clientRepository;
    private readonly ITaxFilingRepository _filingRepository;
    private readonly ITaskRepository _taskRepository;
    private readonly IDocumentRepository _documentRepository;
    private readonly IUserRepository _userRepository;
    private readonly IAuditLogRepository _auditLogRepository;

    public DashboardService(
        IClientRepository clientRepository,
        ITaxFilingRepository filingRepository,
        ITaskRepository taskRepository,
        IDocumentRepository documentRepository,
        IUserRepository userRepository,
        IAuditLogRepository auditLogRepository)
    {
        _clientRepository = clientRepository;
        _filingRepository = filingRepository;
        _taskRepository = taskRepository;
        _documentRepository = documentRepository;
        _userRepository = userRepository;
        _auditLogRepository = auditLogRepository;
    }

    public async Task<ClientDashboardDto> GetClientDashboardAsync(int userId, int fiscalYear = 2026)
    {
        var client = await _clientRepository.GetByUserIdAsync(userId)
            ?? throw new AppException("Client profile not found for this account.", StatusCodes.Status404NotFound);

        var timeline = (await _clientRepository.GetTimelineAsync(client.Id, fiscalYear)).Select(t => t.ToDto()).ToList();
        var filings = (await _filingRepository.GetByClientAsync(client.Id, fiscalYear)).ToList();
        var tasks = (await _taskRepository.GetByClientAsync(client.Id)).ToList();

        var upcomingDeadlines = filings
            .Where(f => f.Status is ComplianceStatuses.Upcoming or ComplianceStatuses.Scheduled or ComplianceStatuses.ActionRequired or ComplianceStatuses.Overdue)
            .OrderBy(f => f.DueDate)
            .Select(f => f.ToDto())
            .ToList();

        var recentSubmissions = filings
            .Where(f => f.Status == ComplianceStatuses.Filed)
            .OrderByDescending(f => f.SubmittedAt ?? f.DueDate)
            .Select(f => f.ToDto())
            .ToList();

        return new ClientDashboardDto
        {
            Client = client.ToClientSummaryDto(),
            FiscalYear = fiscalYear,
            ComplianceRate = client.ComplianceRate,
            FiledReturnsYtd = recentSubmissions.Count,
            UpcomingFilingsCount = filings.Count(f => f.Status is ComplianceStatuses.Upcoming or ComplianceStatuses.Scheduled or ComplianceStatuses.InReview),
            ActionRequiredCount = filings.Count(f => f.Status is ComplianceStatuses.ActionRequired or ComplianceStatuses.Overdue),
            OpenRequestsCount = tasks.Count(t => !t.IsCompleted),
            Timeline = timeline,
            UpcomingDeadlines = upcomingDeadlines,
            MyTasks = tasks.Select(t => t.ToDto()).ToList(),
            RecentSubmissions = recentSubmissions
        };
    }

    public async Task<StaffDashboardDto> GetStaffDashboardAsync(int staffUserId, int fiscalYear = 2026)
    {
        var clients = (await _clientRepository.GetByAssignedStaffIdAsync(staffUserId)).ToList();
        var filings = (await _filingRepository.GetByAssignedStaffAsync(staffUserId, fiscalYear)).ToList();
        var tasks = (await _taskRepository.GetByAssignedStaffAsync(staffUserId)).ToList();
        var docs = (await _documentRepository.GetByAssignedStaffAsync(staffUserId)).ToList();

        return new StaffDashboardDto
        {
            AssignedClientsCount = clients.Count,
            PendingFilingsCount = filings.Count(f => f.Status is ComplianceStatuses.Upcoming or ComplianceStatuses.Scheduled or ComplianceStatuses.InReview),
            ActionRequiredCount = filings.Count(f => f.Status is ComplianceStatuses.ActionRequired or ComplianceStatuses.Overdue),
            OpenTasksCount = tasks.Count(t => !t.IsCompleted),
            DocumentsToReviewCount = docs.Count(d => d.Status == "Submitted"),
            AssignedClients = clients.Select(c => c.ToClientSummaryDto()).ToList(),
            WorkQueueFilings = filings.Where(f => f.Status != ComplianceStatuses.Filed).Select(f => f.ToDto()).ToList(),
            ActiveTasks = tasks.Select(t => t.ToDto()).ToList(),
            RecentDocuments = docs.Select(d => d.ToDto()).ToList()
        };
    }

    public async Task<AdminDashboardDto> GetAdminDashboardAsync(int fiscalYear = 2026)
    {
        var clients = (await _clientRepository.GetAllAsync()).ToList();
        var filings = (await _filingRepository.GetAllAsync(fiscalYear)).ToList();
        var tasks = (await _taskRepository.GetAllAsync()).ToList();
        var staff = (await _userRepository.GetAllAsync(Roles.Staff)).ToList();

        return new AdminDashboardDto
        {
            TotalClients = clients.Count,
            AverageComplianceRate = clients.Count > 0 ? Math.Round(clients.Average(c => c.ComplianceRate), 1) : 0,
            TotalFiledReturns = filings.Count(f => f.Status == ComplianceStatuses.Filed),
            PendingFilings = filings.Count(f => f.Status is ComplianceStatuses.Upcoming or ComplianceStatuses.Scheduled or ComplianceStatuses.InReview),
            ActionRequiredFilings = filings.Count(f => f.Status is ComplianceStatuses.ActionRequired or ComplianceStatuses.Overdue),
            OpenClientRequests = tasks.Count(t => !t.IsCompleted),
            Clients = clients.Select(c => c.ToClientSummaryDto()).ToList(),
            ApprovalQueue = filings.Where(f => f.Status != ComplianceStatuses.Filed).OrderBy(f => f.DueDate).Select(f => f.ToDto()).ToList(),
            EscalatedTasks = tasks.Where(t => !t.IsCompleted).Select(t => t.ToDto()).ToList(),
            StaffMembers = staff.Select(s => s.ToUserSummaryDto()).ToList()
        };
    }

    public async Task<SuperAdminDashboardDto> GetSuperAdminDashboardAsync(int fiscalYear = 2026)
    {
        var users = (await _userRepository.GetAllAsync()).ToList();
        var clients = (await _clientRepository.GetAllAsync()).ToList();
        var filings = (await _filingRepository.GetAllAsync(fiscalYear)).ToList();
        var taxForms = (await _filingRepository.GetTaxFormTypesAsync()).ToList();
        var logs = (await _auditLogRepository.GetRecentAsync(30)).ToList();

        var roleDist = users
            .GroupBy(u => u.RoleName)
            .ToDictionary(g => g.Key, g => g.Count());

        return new SuperAdminDashboardDto
        {
            TotalUsers = users.Count,
            ActiveUsers = users.Count(u => u.IsActive),
            TotalClients = clients.Count,
            AverageComplianceRate = clients.Count > 0 ? Math.Round(clients.Average(c => c.ComplianceRate), 1) : 0,
            TotalFiledReturns = filings.Count(f => f.Status == ComplianceStatuses.Filed),
            ActionRequiredFilings = filings.Count(f => f.Status is ComplianceStatuses.ActionRequired or ComplianceStatuses.Overdue),
            RoleDistribution = roleDist,
            Users = users.Select(u => u.ToUserSummaryDto()).ToList(),
            TaxFormCatalog = taxForms.Select(t => t.ToDto()).ToList(),
            RecentAuditLogs = logs.Select(l => l.ToDto()).ToList()
        };
    }
}
