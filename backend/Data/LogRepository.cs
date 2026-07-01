using MongoDB.Driver;
using UserManagementApi.Models;

namespace UserManagementApi.Data;

public class LogRepository : ILogRepository
{
    private readonly IMongoCollection<LogEntry> _logs;

    public LogRepository(MongoDbContext context)
    {
        _logs = context.Logs;
    }

    public async Task<LogEntry> IngestAsync(LogEntry log)
    {
        log.Timestamp = DateTime.UtcNow;
        await _logs.InsertOneAsync(log);
        return log;
    }

    public async Task<(List<LogEntry> Items, long Total)> GetAllAsync(
        int page,
        int pageSize,
        string? userId,
        string? action,
        string? status,
        string? sortBy,
        string? sortOrder)
    {
        var filterBuilder = Builders<LogEntry>.Filter;
        var filter = filterBuilder.Empty;

        if (!string.IsNullOrWhiteSpace(userId))
        {
            filter &= filterBuilder.Eq(l => l.UserId, userId);
        }

        if (!string.IsNullOrWhiteSpace(action))
        {
            if (Enum.TryParse<LogAction>(action, ignoreCase: true, out var parsedAction))
            {
                filter &= filterBuilder.Eq(l => l.Action, parsedAction);
            }
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (Enum.TryParse<LogStatus>(status, ignoreCase: true, out var parsedStatus))
            {
                filter &= filterBuilder.Eq(l => l.Status, parsedStatus);
            }
        }

        var sortBuilder = Builders<LogEntry>.Sort;
        SortDefinition<LogEntry> sort;

        if (!string.IsNullOrWhiteSpace(sortBy))
        {
            var isDescending = string.Equals(sortOrder, "desc", StringComparison.OrdinalIgnoreCase);
            sort = isDescending
                ? sortBuilder.Descending(new StringFieldDefinition<LogEntry>(sortBy))
                : sortBuilder.Ascending(new StringFieldDefinition<LogEntry>(sortBy));
        }
        else
        {
            sort = sortBuilder.Descending(l => l.Timestamp);
        }

        var total = await _logs.CountDocumentsAsync(filter);

        var skip = (page - 1) * pageSize;
        var items = await _logs
            .Find(filter)
            .Sort(sort)
            .Skip(skip)
            .Limit(pageSize)
            .ToListAsync();

        return (items, total);
    }
}
