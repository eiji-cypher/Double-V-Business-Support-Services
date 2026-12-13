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
public class SubmissionsController : ControllerBase
{
    private readonly IComplianceService _complianceService;

    public SubmissionsController(IComplianceService complianceService)
    {
        _complianceService = complianceService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IEnumerable<TaxFilingDto>>>> GetFilings(
        [FromQuery] int? fiscalYear = null,
        [FromQuery] string? status = null)
    {
        var data = await _complianceService.GetFilingsAsync(User.GetUserId(), User.GetUserRole(), fiscalYear, status);
        return Ok(ApiResponse<IEnumerable<TaxFilingDto>>.Ok(data));
    }

    [HttpGet("tax-forms")]
    public async Task<ActionResult<ApiResponse<IEnumerable<TaxFormTypeDto>>>> GetTaxFormTypes()
    {
        var forms = await _complianceService.GetTaxFormTypesAsync();
        return Ok(ApiResponse<IEnumerable<TaxFormTypeDto>>.Ok(forms));
    }

    [HttpPost]
    [Authorize(Roles = Roles.StaffAndAbove)]
    public async Task<ActionResult<ApiResponse<TaxFilingDto>>> CreateFiling([FromBody] CreateTaxFilingDto dto)
    {
        var created = await _complianceService.CreateFilingAsync(dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<TaxFilingDto>.Ok(created, "Tax filing scheduled."));
    }

    [HttpPatch("{filingId:int}/status")]
    [Authorize(Roles = Roles.StaffAndAbove)]
    public async Task<ActionResult<ApiResponse<TaxFilingDto>>> UpdateStatus(int filingId, [FromBody] UpdateFilingStatusDto dto)
    {
        var updated = await _complianceService.UpdateFilingStatusAsync(filingId, dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<TaxFilingDto>.Ok(updated, "Filing status updated."));
    }
}
