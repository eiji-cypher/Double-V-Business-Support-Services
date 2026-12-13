using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Profile;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SettingsController : ControllerBase
{
    private readonly IProfileSettingsService _profileSettingsService;

    public SettingsController(IProfileSettingsService profileSettingsService)
    {
        _profileSettingsService = profileSettingsService;
    }

    [HttpGet("profile")]
    public async Task<ActionResult<ApiResponse<MySettingsDto>>> GetMySettings()
    {
        var data = await _profileSettingsService.GetMySettingsAsync(User.GetUserId());
        return Ok(ApiResponse<MySettingsDto>.Ok(data));
    }

    [HttpPut("profile")]
    public async Task<ActionResult<ApiResponse<ProfileUpdateResultDto>>> UpdateMyProfile([FromBody] UpdateMyProfileDto dto)
    {
        var result = await _profileSettingsService.SubmitProfileUpdateAsync(User.GetUserId(), User.GetUserRole(), dto);
        return Ok(ApiResponse<ProfileUpdateResultDto>.Ok(result, result.StatusMessage));
    }

    [HttpGet("change-requests")]
    [Authorize(Roles = Roles.AdminOrSuperAdmin)]
    public async Task<ActionResult<ApiResponse<IEnumerable<ProfileChangeRequestDto>>>> GetChangeRequests([FromQuery] string? status = null)
    {
        var list = await _profileSettingsService.GetChangeRequestsAsync(status);
        return Ok(ApiResponse<IEnumerable<ProfileChangeRequestDto>>.Ok(list));
    }

    [HttpPost("change-requests/{requestId:int}/review")]
    [Authorize(Roles = Roles.AdminOrSuperAdmin)]
    public async Task<ActionResult<ApiResponse<ProfileChangeRequestDto>>> ReviewChangeRequest(
        int requestId,
        [FromBody] ReviewChangeRequestDto dto)
    {
        var updated = await _profileSettingsService.ReviewChangeRequestAsync(
            requestId,
            dto,
            User.GetUserId(),
            User.GetUserEmail(),
            User.GetUserRole());
        return Ok(ApiResponse<ProfileChangeRequestDto>.Ok(
            updated,
            dto.Approve ? "Profile changes approved and applied." : "Profile changes declined."));
    }
}
