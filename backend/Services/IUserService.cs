using UserManagementApi.Dtos;

namespace UserManagementApi.Services;

public interface IUserService
{
    Task<UserResponse> CreateUserAsync(CreateUserRequest request);
    Task<PaginatedResponse<UserResponse>> ListUsersAsync(UserListQuery query);
    Task<UserResponse?> GetUserByIdAsync(string id);
    Task<UserResponse?> UpdateUserAsync(string id, UpdateUserRequest request);
    Task<bool> DeactivateUserAsync(string id);
    Task<bool> ActivateUserAsync(string id);
}
