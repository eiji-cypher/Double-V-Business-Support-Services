using DoubleV.Api.DTOs.Dashboard;

namespace DoubleV.Api.Services.Interfaces;

public interface IDashboardService
{
    Task<ClientDashboardDto> GetClientDashboardAsync(int userId, int fiscalYear = 2026);
    Task<StaffDashboardDto> GetStaffDashboardAsync(int staffUserId, int fiscalYear = 2026);
    Task<AdminDashboardDto> GetAdminDashboardAsync(int fiscalYear = 2026);
    Task<SuperAdminDashboardDto> GetSuperAdminDashboardAsync(int fiscalYear = 2026);
}
