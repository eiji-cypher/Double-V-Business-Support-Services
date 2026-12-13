using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Dashboard;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("client")]
    [Authorize(Roles = Roles.AllRoles)]
    public async Task<ActionResult<ApiResponse<ClientDashboardDto>>> GetClientDashboard([FromQuery] int fiscalYear = 2026)
    {
        var data = await _dashboardService.GetClientDashboardAsync(User.GetUserId(), fiscalYear);
        return Ok(ApiResponse<ClientDashboardDto>.Ok(data));
    }

    [HttpGet("staff")]
    [Authorize(Roles = Roles.StaffAndAbove)]
    public async Task<ActionResult<ApiResponse<StaffDashboardDto>>> GetStaffDashboard([FromQuery] int fiscalYear = 2026)
    {
        var data = await _dashboardService.GetStaffDashboardAsync(User.GetUserId(), fiscalYear);
        return Ok(ApiResponse<StaffDashboardDto>.Ok(data));
    }

    [HttpGet("admin")]
    [Authorize(Roles = Roles.AdminOrSuperAdmin)]
    public async Task<ActionResult<ApiResponse<AdminDashboardDto>>> GetAdminDashboard([FromQuery] int fiscalYear = 2026)
    {
        var data = await _dashboardService.GetAdminDashboardAsync(fiscalYear);
        return Ok(ApiResponse<AdminDashboardDto>.Ok(data));
    }

    [HttpGet("superadmin")]
    [Authorize(Roles = Roles.SuperAdmin)]
    public async Task<ActionResult<ApiResponse<SuperAdminDashboardDto>>> GetSuperAdminDashboard([FromQuery] int fiscalYear = 2026)
    {
        var data = await _dashboardService.GetSuperAdminDashboardAsync(fiscalYear);
        return Ok(ApiResponse<SuperAdminDashboardDto>.Ok(data));
    }
}
