using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Clients;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ClientsController : ControllerBase
{
    private readonly IUserManagementService _userService;

    public ClientsController(IUserManagementService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IEnumerable<ClientSummaryDto>>>> GetClients()
    {
        var clients = await _userService.GetClientsAsync(User.GetUserId(), User.GetUserRole());
        return Ok(ApiResponse<IEnumerable<ClientSummaryDto>>.Ok(clients));
    }

    [HttpPut("{clientId:int}")]
    [Authorize(Roles = Roles.SuperAdmin)]
    public async Task<ActionResult<ApiResponse<ClientSummaryDto>>> UpdateClient(int clientId, [FromBody] UpdateClientDto dto)
    {
        var updated = await _userService.UpdateClientAsync(clientId, dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<ClientSummaryDto>.Ok(updated, "Client organization updated."));
    }

    [HttpPatch("{clientId:int}/assign-staff")]
    [Authorize(Roles = Roles.AdminOrSuperAdmin)]
    public async Task<ActionResult<ApiResponse<object>>> AssignStaff(int clientId, [FromBody] AssignStaffDto dto)
    {
        await _userService.AssignStaffToClientAsync(clientId, dto.StaffUserId, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<object>.Ok(new { clientId, dto.StaffUserId }, "Assigned staff updated."));
    }
}
