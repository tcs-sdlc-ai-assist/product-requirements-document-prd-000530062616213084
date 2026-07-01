using UserManagementApi.Dtos;
using UserManagementApi.Models;

namespace UserManagementApi.Services;

public interface ILogService
{
    Task IngestLogAsync(string userId, LogAction action, LogStatus status, string? details);
    Task<PaginatedResponse<LogEntryResponse>> GetLogsAsync(LogQueryParams query);
}
