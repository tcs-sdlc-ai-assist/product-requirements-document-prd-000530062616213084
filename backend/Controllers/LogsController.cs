using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UserManagementApi.Dtos;
using UserManagementApi.Models;
using UserManagementApi.Services;

namespace UserManagementApi.Controllers;

[ApiController]
[Route("api/v1/logs")]
public class LogsController(ILogService logService) : ControllerBase
{
    [HttpPost("ingest")]
    [Authorize]
    public async Task<IActionResult> Ingest([FromBody] IngestLogRequest request)
    {
        if (!Enum.TryParse<LogAction>(request.Action, ignoreCase: true, out var action))
        {
            return BadRequest(new ErrorResponse(400, "Validation failed",
                new List<string>
                {
                    $"action must be one of: {string.Join(", ", Enum.GetNames<LogAction>())}"
                }));
        }

        if (!Enum.TryParse<LogStatus>(request.Status, ignoreCase: true, out var status))
        {
            return BadRequest(new ErrorResponse(400, "Validation failed",
                new List<string>
                {
                    $"status must be one of: {string.Join(", ", Enum.GetNames<LogStatus>())}"
                }));
        }

        try
        {
            await logService.IngestLogAsync(request.UserId, action, status, request.Details);
            return StatusCode(201, new { logId = request.UserId });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PaginatedResponse<LogEntryResponse>>> GetLogs([FromQuery] LogQueryParams query)
    {
        if (query.PageSize > 100)
        {
            return UnprocessableEntity(new ErrorResponse(422, "pageSize must not exceed 100"));
        }

        try
        {
            var response = await logService.GetLogsAsync(query);
            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new ErrorResponse(400, ex.Message));
        }
    }
}
