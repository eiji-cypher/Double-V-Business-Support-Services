using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = Roles.SuperAdmin)]
public class AuditLogsController : ControllerBase
{
    private readonly IUserManagementService _userService;

    public AuditLogsController(IUserManagementService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IEnumerable<AuditLogDto>>>> GetLogs([FromQuery] int take = 50)
    {
        var logs = await _userService.GetAuditLogsAsync(Math.Clamp(take, 1, 200));
        return Ok(ApiResponse<IEnumerable<AuditLogDto>>.Ok(logs));
    }
}
