using UserManagementApi.Models;

namespace UserManagementApi.Data;

public interface ILogRepository
{
    Task<LogEntry> IngestAsync(LogEntry log);

    Task<(List<LogEntry> Items, long Total)> GetAllAsync(
        int page,
        int pageSize,
        string? userId,
        string? action,
        string? status,
        string? sortBy,
        string? sortOrder);
}
