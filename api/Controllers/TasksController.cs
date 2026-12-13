using DoubleV.Api.Common;
using DoubleV.Api.Common.Constants;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TasksController : ControllerBase
{
    private readonly IComplianceService _complianceService;

    public TasksController(IComplianceService complianceService)
    {
        _complianceService = complianceService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IEnumerable<ComplianceTaskDto>>>> GetTasks()
    {
        var tasks = await _complianceService.GetTasksAsync(User.GetUserId(), User.GetUserRole());
        return Ok(ApiResponse<IEnumerable<ComplianceTaskDto>>.Ok(tasks));
    }

    [HttpPost]
    [Authorize(Roles = Roles.StaffAndAbove)]
    public async Task<ActionResult<ApiResponse<ComplianceTaskDto>>> CreateTask([FromBody] CreateTaskDto dto)
    {
        var created = await _complianceService.CreateTaskAsync(dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<ComplianceTaskDto>.Ok(created, "Compliance task created."));
    }

    [HttpPatch("{taskId:int}/toggle")]
    public async Task<ActionResult<ApiResponse<ComplianceTaskDto>>> ToggleCompletion(int taskId, [FromQuery] bool completed)
    {
        var updated = await _complianceService.ToggleTaskCompletionAsync(taskId, completed, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<ComplianceTaskDto>.Ok(updated, "Task status updated."));
    }
}
