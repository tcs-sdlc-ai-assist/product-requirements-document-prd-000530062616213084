using UserManagementApi.Models;

namespace UserManagementApi.Data;

public interface IUserRepository
{
    Task<(List<User> Items, long Total)> GetAllAsync(
        int page,
        int pageSize,
        string? search,
        string? sortBy,
        string? sortOrder,
        string? country,
        string? education,
        bool? status);

    Task<User?> GetByIdAsync(string id);

    Task<User?> GetByUsernameAsync(string username);

    Task<User> CreateAsync(User user);

    Task<bool> UpdateAsync(string id, User user);

    Task<bool> SetActiveStatusAsync(string id, bool isActive);
}
