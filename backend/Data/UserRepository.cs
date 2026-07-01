using MongoDB.Bson;
using MongoDB.Driver;
using UserManagementApi.Models;

namespace UserManagementApi.Data;

public class UserRepository : IUserRepository
{
    private readonly IMongoCollection<User> _users;

    public UserRepository(MongoDbContext context)
    {
        _users = context.Users;
    }

    public async Task<(List<User> Items, long Total)> GetAllAsync(
        int page,
        int pageSize,
        string? search,
        string? sortBy,
        string? sortOrder,
        string? country,
        string? education,
        bool? status)
    {
        var filterBuilder = Builders<User>.Filter;
        var filter = filterBuilder.Empty;

        if (!string.IsNullOrWhiteSpace(search))
        {
            var regex = new BsonRegularExpression(search, "i");
            var searchFilter = filterBuilder.Or(
                filterBuilder.Regex(u => u.Username, regex),
                filterBuilder.Regex(u => u.Aadhaar, regex),
                filterBuilder.Regex(u => u.Pan, regex),
                filterBuilder.Regex(u => u.City, regex));
            filter &= searchFilter;
        }

        if (!string.IsNullOrWhiteSpace(country))
        {
            filter &= filterBuilder.Eq(u => u.Country, country);
        }

        if (!string.IsNullOrWhiteSpace(education))
        {
            filter &= filterBuilder.Eq(u => u.Education, education);
        }

        if (status.HasValue)
        {
            filter &= filterBuilder.Eq(u => u.IsActive, status.Value);
        }

        var sortBuilder = Builders<User>.Sort;
        SortDefinition<User> sort;

        if (!string.IsNullOrWhiteSpace(sortBy))
        {
            var isDescending = string.Equals(sortOrder, "desc", StringComparison.OrdinalIgnoreCase);
            sort = isDescending
                ? sortBuilder.Descending(new StringFieldDefinition<User>(sortBy))
                : sortBuilder.Ascending(new StringFieldDefinition<User>(sortBy));
        }
        else
        {
            sort = sortBuilder.Descending(u => u.CreatedAt);
        }

        var total = await _users.CountDocumentsAsync(filter);

        var skip = (page - 1) * pageSize;
        var items = await _users
            .Find(filter)
            .Sort(sort)
            .Skip(skip)
            .Limit(pageSize)
            .ToListAsync();

        return (items, total);
    }

    public async Task<User?> GetByIdAsync(string id)
    {
        if (!ObjectId.TryParse(id, out _))
        {
            return null;
        }

        return await _users.Find(u => u.Id == id).FirstOrDefaultAsync();
    }

    public async Task<User?> GetByUsernameAsync(string username)
    {
        var filter = Builders<User>.Filter.Regex(
            u => u.Username,
            new BsonRegularExpression($"^{System.Text.RegularExpressions.Regex.Escape(username)}$", "i"));

        return await _users.Find(filter).FirstOrDefaultAsync();
    }

    public async Task<User> CreateAsync(User user)
    {
        user.CreatedAt = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;

        await _users.InsertOneAsync(user);
        return user;
    }

    public async Task<bool> UpdateAsync(string id, User user)
    {
        if (!ObjectId.TryParse(id, out _))
        {
            return false;
        }

        user.Id = id;
        user.UpdatedAt = DateTime.UtcNow;

        var result = await _users.ReplaceOneAsync(
            u => u.Id == id,
            user);

        return result.IsAcknowledged && result.ModifiedCount > 0;
    }

    public async Task<bool> SetActiveStatusAsync(string id, bool isActive)
    {
        if (!ObjectId.TryParse(id, out _))
        {
            return false;
        }

        var update = Builders<User>.Update
            .Set(u => u.IsActive, isActive)
            .Set(u => u.UpdatedAt, DateTime.UtcNow);

        var result = await _users.UpdateOneAsync(
            u => u.Id == id,
            update);

        return result.IsAcknowledged && result.ModifiedCount > 0;
    }
}
