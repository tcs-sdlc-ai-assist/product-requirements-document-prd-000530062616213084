using Microsoft.Extensions.Logging;
using UserManagementApi.Data;
using UserManagementApi.Dtos;
using UserManagementApi.Models;

namespace UserManagementApi.Services;

public class LogService : ILogService
{
    private readonly ILogRepository _logRepository;
    private readonly IEncryptionService _encryptionService;
    private readonly ILogger<LogService> _logger;

    public LogService(
        ILogRepository logRepository,
        IEncryptionService encryptionService,
        ILogger<LogService> logger)
    {
        _logRepository = logRepository;
        _encryptionService = encryptionService;
        _logger = logger;
    }

    public async Task IngestLogAsync(string userId, LogAction action, LogStatus status, string? details)
    {
        try
        {
            var logEntry = new LogEntry
            {
                UserId = userId,
                Action = action,
                Status = status,
                Details = details != null ? _encryptionService.Encrypt(details) : null
            };

            await _logRepository.IngestAsync(logEntry);

            _logger.LogInformation(
                "Log ingested: Action={Action}, Status={Status}, UserId={UserId}",
                action, status, userId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to ingest log: Action={Action}, Status={Status}, UserId={UserId}",
                action, status, userId);
            throw;
        }
    }

    public async Task<PaginatedResponse<LogEntryResponse>> GetLogsAsync(LogQueryParams query)
    {
        try
        {
            var (items, total) = await _logRepository.GetAllAsync(
                query.Page,
                query.PageSize,
                query.UserId,
                query.Action,
                query.Status,
                query.SortBy,
                query.SortOrder);

            var responses = items.Select(MapToLogEntryResponse).ToList();

            return new PaginatedResponse<LogEntryResponse>(
                responses,
                (int)total,
                query.Page,
                query.PageSize);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve logs");
            throw;
        }
    }

    private LogEntryResponse MapToLogEntryResponse(LogEntry entry)
    {
        string? decryptedDetails = null;

        if (!string.IsNullOrEmpty(entry.Details))
        {
            try
            {
                decryptedDetails = _encryptionService.Decrypt(entry.Details);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to decrypt log details for LogId={LogId}", entry.Id);
                decryptedDetails = "[decryption failed]";
            }
        }

        return new LogEntryResponse(
            entry.Id,
            entry.UserId,
            entry.Action.ToString(),
            entry.Timestamp,
            entry.Status.ToString(),
            decryptedDetails);
    }
}
