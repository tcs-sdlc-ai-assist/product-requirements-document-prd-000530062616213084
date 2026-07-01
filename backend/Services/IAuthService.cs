using UserManagementApi.Dtos;

namespace UserManagementApi.Services;

public interface IAuthService
{
    Task<LoginResponse?> LoginAsync(LoginRequest request);
    Task<RefreshResponse?> RefreshTokenAsync(RefreshRequest request);
}
