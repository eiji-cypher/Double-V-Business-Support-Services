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
public class DocumentsController : ControllerBase
{
    private readonly IComplianceService _complianceService;

    public DocumentsController(IComplianceService complianceService)
    {
        _complianceService = complianceService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IEnumerable<ClientDocumentDto>>>> GetDocuments()
    {
        var docs = await _complianceService.GetDocumentsAsync(User.GetUserId(), User.GetUserRole());
        return Ok(ApiResponse<IEnumerable<ClientDocumentDto>>.Ok(docs));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<ClientDocumentDto>>> UploadDocument([FromBody] CreateDocumentRecordDto dto)
    {
        var doc = await _complianceService.UploadDocumentRecordAsync(dto, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<ClientDocumentDto>.Ok(doc, "Document uploaded."));
    }

    [HttpPatch("{documentId:int}/status")]
    [Authorize(Roles = Roles.StaffAndAbove)]
    public async Task<ActionResult<ApiResponse<object>>> UpdateStatus(int documentId, [FromQuery] string status)
    {
        await _complianceService.UpdateDocumentStatusAsync(documentId, status, User.GetUserId(), User.GetUserEmail(), User.GetUserRole());
        return Ok(ApiResponse<object>.Ok(new { documentId, status }, "Document status updated."));
    }
}
