using MongoDB.Driver;
using UserManagementApi.Models;

namespace UserManagementApi.Data;

public class MongoDbContext
{
    private readonly IMongoDatabase _database;

    public MongoDbContext(IConfiguration configuration)
    {
        var connectionString = configuration["MongoDB:ConnectionString"]
            ?? throw new InvalidOperationException("MongoDB:ConnectionString is missing from configuration.");
        var databaseName = configuration["MongoDB:DatabaseName"]
            ?? throw new InvalidOperationException("MongoDB:DatabaseName is missing from configuration.");

        var client = new MongoClient(connectionString);
        _database = client.GetDatabase(databaseName);
    }

    public IMongoCollection<User> Users => _database.GetCollection<User>("users");

    public IMongoCollection<LogEntry> Logs => _database.GetCollection<LogEntry>("logs");

    public async Task EnsureIndexesCreatedAsync()
    {
        // Users collection indexes
        var userIndexes = new List<CreateIndexModel<User>>
        {
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.Username),
                new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.City)),
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.Country)),
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.Education)),
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.IsActive))
        };

        await Users.Indexes.CreateManyAsync(userIndexes);

        // Logs collection indexes
        var logIndexes = new List<CreateIndexModel<LogEntry>>
        {
            new CreateIndexModel<LogEntry>(
                Builders<LogEntry>.IndexKeys.Ascending(l => l.UserId)),
            new CreateIndexModel<LogEntry>(
                Builders<LogEntry>.IndexKeys.Ascending(l => l.Action)),
            new CreateIndexModel<LogEntry>(
                Builders<LogEntry>.IndexKeys.Ascending(l => l.Status)),
            new CreateIndexModel<LogEntry>(
                Builders<LogEntry>.IndexKeys.Ascending(l => l.Timestamp)),
            new CreateIndexModel<LogEntry>(
                Builders<LogEntry>.IndexKeys
                    .Ascending(l => l.Action)
                    .Ascending(l => l.Status)
                    .Ascending(l => l.Timestamp))
        };

        await Logs.Indexes.CreateManyAsync(logIndexes);
    }
}
