using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Users;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = Roles.AdminOrSuperAdmin)]
public class UsersController : ControllerBase
{
    private readonly IUserManagementService _userService;

    public UsersController(IUserManagementService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IEnumerable<UserSummaryDto>>>> GetUsers([FromQuery] string? role = null)
    {
        var users = await _userService.GetUsersAsync(role);
        return Ok(ApiResponse<IEnumerable<UserSummaryDto>>.Ok(users));
    }

    [HttpPost]
    [Authorize(Roles = Roles.SuperAdmin)]
    public async Task<ActionResult<ApiResponse<UserSummaryDto>>> CreateUser([FromBody] CreateUserDto dto)
    {
        var created = await _userService.CreateUserAsync(dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<UserSummaryDto>.Ok(created, "User account created."));
    }

    [HttpPut("{userId:int}")]
    [Authorize(Roles = Roles.SuperAdmin)]
    public async Task<ActionResult<ApiResponse<UserSummaryDto>>> UpdateUser(int userId, [FromBody] UpdateUserDto dto)
    {
        var updated = await _userService.UpdateUserAsync(userId, dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<UserSummaryDto>.Ok(updated, "User account updated."));
    }

    [HttpPatch("{userId:int}/status")]
    [Authorize(Roles = Roles.SuperAdmin)]
    public async Task<ActionResult<ApiResponse<object>>> ToggleStatus(int userId, [FromBody] ToggleUserStatusDto dto)
    {
        await _userService.ToggleUserActiveAsync(userId, dto.IsActive, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<object>.Ok(new { userId, dto.IsActive }, "User account status updated."));
    }
}
