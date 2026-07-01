using System.ComponentModel.DataAnnotations;

namespace UserManagementApi.Dtos;

public record IngestLogRequest(
    [Required] string UserId,
    [Required] string Action,
    DateTime Timestamp,
    [Required] string Status,
    string? Details
);

public record LogEntryResponse(
    string Id,
    string UserId,
    string Action,
    DateTime Timestamp,
    string Status,
    string? Details
);

public class LogQueryParams
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? UserId { get; set; }
    public string? Action { get; set; }
    public string? Status { get; set; }
    public string? SortBy { get; set; } = "timestamp";
    public string? SortOrder { get; set; } = "desc";
}
