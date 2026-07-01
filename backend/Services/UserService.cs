using Microsoft.Extensions.Logging;
using UserManagementApi.Data;
using UserManagementApi.Dtos;
using UserManagementApi.Models;

namespace UserManagementApi.Services;

public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;
    private readonly ILogService _logService;
    private readonly ILogger<UserService> _logger;

    public UserService(
        IUserRepository userRepository,
        ILogService logService,
        ILogger<UserService> logger)
    {
        _userRepository = userRepository;
        _logService = logService;
        _logger = logger;
    }

    public async Task<UserResponse> CreateUserAsync(CreateUserRequest request)
    {
        var existingUser = await _userRepository.GetByUsernameAsync(request.Username);
        if (existingUser != null)
        {
            throw new InvalidOperationException($"Username '{request.Username}' already exists.");
        }

        if (!Enum.TryParse<UserRole>(request.Role, ignoreCase: true, out var role))
        {
            throw new ArgumentException($"Invalid role: '{request.Role}'. Valid roles are: {string.Join(", ", Enum.GetNames<UserRole>())}.");
        }

        var user = new User
        {
            Username = request.Username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Aadhaar = request.Aadhaar,
            Pan = request.Pan,
            City = request.City,
            Country = request.Country,
            Education = request.Education,
            Role = role,
            IsActive = true
        };

        var createdUser = await _userRepository.CreateAsync(user);

        _logger.LogInformation("User created: UserId={UserId}, Username={Username}", createdUser.Id, createdUser.Username);

        await _logService.IngestLogAsync(
            createdUser.Id,
            LogAction.CreateUser,
            LogStatus.Success,
            $"User '{createdUser.Username}' created with role '{createdUser.Role}'");

        return MapToUserResponse(createdUser);
    }

    public async Task<PaginatedResponse<UserResponse>> ListUsersAsync(UserListQuery query)
    {
        var (items, total) = await _userRepository.GetAllAsync(
            query.Page,
            query.PageSize,
            query.Search,
            query.SortBy,
            query.SortOrder,
            query.Country,
            query.Education,
            query.Status);

        var responses = items.Select(MapToUserResponse).ToList();

        return new PaginatedResponse<UserResponse>(
            responses,
            (int)total,
            query.Page,
            query.PageSize);
    }

    public async Task<UserResponse?> GetUserByIdAsync(string id)
    {
        var user = await _userRepository.GetByIdAsync(id);
        if (user == null)
        {
            return null;
        }

        return MapToUserResponse(user);
    }

    public async Task<UserResponse?> UpdateUserAsync(string id, UpdateUserRequest request)
    {
        var user = await _userRepository.GetByIdAsync(id);
        if (user == null)
        {
            return null;
        }

        if (!Enum.TryParse<UserRole>(request.Role, ignoreCase: true, out var role))
        {
            throw new ArgumentException($"Invalid role: '{request.Role}'. Valid roles are: {string.Join(", ", Enum.GetNames<UserRole>())}.");
        }

        user.Username = request.Username;
        user.Aadhaar = request.Aadhaar;
        user.Pan = request.Pan;
        user.City = request.City;
        user.Country = request.Country;
        user.Education = request.Education;
        user.Role = role;

        var updated = await _userRepository.UpdateAsync(id, user);
        if (!updated)
        {
            _logger.LogWarning("Failed to update user: UserId={UserId}", id);
            return null;
        }

        _logger.LogInformation("User updated: UserId={UserId}, Username={Username}", id, user.Username);

        await _logService.IngestLogAsync(
            id,
            LogAction.UpdateUser,
            LogStatus.Success,
            $"User '{user.Username}' updated");

        return MapToUserResponse(user);
    }

    public async Task<bool> DeactivateUserAsync(string id)
    {
        var result = await _userRepository.SetActiveStatusAsync(id, false);
        if (!result)
        {
            _logger.LogWarning("Failed to deactivate user: UserId={UserId}", id);
            return false;
        }

        _logger.LogInformation("User deactivated: UserId={UserId}", id);

        await _logService.IngestLogAsync(
            id,
            LogAction.DeleteUser,
            LogStatus.Success,
            $"User '{id}' deactivated");

        return true;
    }

    public async Task<bool> ActivateUserAsync(string id)
    {
        var result = await _userRepository.SetActiveStatusAsync(id, true);
        if (!result)
        {
            _logger.LogWarning("Failed to activate user: UserId={UserId}", id);
            return false;
        }

        _logger.LogInformation("User activated: UserId={UserId}", id);

        await _logService.IngestLogAsync(
            id,
            LogAction.RestoreUser,
            LogStatus.Success,
            $"User '{id}' activated");

        return true;
    }

    private static UserResponse MapToUserResponse(User user)
    {
        return new UserResponse(
            user.Id,
            user.Username,
            user.Aadhaar,
            user.Pan,
            user.City,
            user.Country,
            user.Education,
            user.IsActive,
            user.Role.ToString(),
            user.CreatedAt,
            user.UpdatedAt);
    }
}
