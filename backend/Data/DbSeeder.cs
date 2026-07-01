using MongoDB.Driver;
using UserManagementApi.Models;

namespace UserManagementApi.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(MongoDbContext context)
    {
        var existingAdmin = await context.Users
            .Find(u => u.Username == "admin")
            .FirstOrDefaultAsync();

        if (existingAdmin is not null)
        {
            return;
        }

        var adminUser = new User
        {
            Username = "admin",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
            Role = UserRole.Admin,
            IsActive = true,
            Aadhaar = string.Empty,
            Pan = string.Empty,
            City = string.Empty,
            Country = string.Empty,
            Education = string.Empty,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await context.Users.InsertOneAsync(adminUser);
    }
}
