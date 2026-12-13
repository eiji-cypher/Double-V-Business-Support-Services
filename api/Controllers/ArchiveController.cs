using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Archive;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ArchiveController : ControllerBase
{
    private readonly IArchiveService _archiveService;

    public ArchiveController(IArchiveService archiveService)
    {
        _archiveService = archiveService;
    }

    [HttpGet]
    [Authorize(Roles = Roles.AdminOrSuperAdmin)]
    public async Task<ActionResult<ApiResponse<IEnumerable<ArchivedRecordDto>>>> GetArchived([FromQuery] string? entityType = null)
    {
        var records = await _archiveService.GetArchivedAsync(entityType);
        return Ok(ApiResponse<IEnumerable<ArchivedRecordDto>>.Ok(records));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<object>>> Archive([FromBody] ArchiveItemRequestDto dto)
    {
        await _archiveService.ArchiveAsync(dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<object>.Ok(
            new { dto.EntityType, dto.EntityId },
            "Item safely moved to Archive & Recovery Center. It can be restored anytime."));
    }

    [HttpPost("restore")]
    [Authorize(Roles = Roles.AdminOrSuperAdmin)]
    public async Task<ActionResult<ApiResponse<object>>> Restore([FromBody] RestoreItemRequestDto dto)
    {
        await _archiveService.RestoreAsync(dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<object>.Ok(
            new { dto.EntityType, dto.EntityId },
            "Item restored back to active status."));
    }
}
