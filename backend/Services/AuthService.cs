using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using UserManagementApi.Data;
using UserManagementApi.Dtos;
using UserManagementApi.Models;

namespace UserManagementApi.Services;

public class AuthService(
    IUserRepository userRepository,
    ITokenService tokenService,
    ILogService logService,
    ILogger<AuthService> logger,
    IConfiguration config) : IAuthService
{
    public async Task<LoginResponse?> LoginAsync(LoginRequest request)
    {
        var user = await userRepository.GetByUsernameAsync(request.Username);
        if (user is null)
        {
            logger.LogWarning("Login attempt for non-existent user {Username}", request.Username);
            return null;
        }

        if (!user.IsActive)
        {
            logger.LogWarning("Login attempt for inactive user {UserId}", user.Id);
            await logService.IngestLogAsync(user.Id, LogAction.LoginFailure, LogStatus.Failure, "Account is inactive");
            return null;
        }

        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            logger.LogWarning("Invalid password for user {UserId}", user.Id);
            await logService.IngestLogAsync(user.Id, LogAction.LoginFailure, LogStatus.Failure, "Invalid password");
            return null;
        }

        var token = tokenService.CreateToken(user);
        var refreshToken = Guid.NewGuid().ToString("N");
        var expiresMinutes = int.Parse(config.GetSection("Jwt")["ExpiresMinutes"] ?? "60");

        logger.LogInformation("User {UserId} logged in successfully", user.Id);
        await logService.IngestLogAsync(user.Id, LogAction.LoginSuccess, LogStatus.Success, "User logged in");

        return new LoginResponse(token, refreshToken, user.Role.ToString(), expiresMinutes * 60);
    }

    public async Task<RefreshResponse?> RefreshTokenAsync(RefreshRequest request)
    {
        try
        {
            var jwtSection = config.GetSection("Jwt");
            var secret = jwtSection["Secret"]!;
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));

            var tokenHandler = new JwtSecurityTokenHandler();
            var validationParams = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = jwtSection["Issuer"],
                ValidateAudience = true,
                ValidAudience = jwtSection["Audience"],
                ValidateLifetime = false,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = key
            };

            var principal = tokenHandler.ValidateToken(request.RefreshToken, validationParams, out _);
            var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrEmpty(userId))
            {
                logger.LogWarning("Refresh token missing user id claim");
                return null;
            }

            var user = await userRepository.GetByIdAsync(userId);
            if (user is null || !user.IsActive)
            {
                logger.LogWarning("Refresh token for invalid or inactive user {UserId}", userId);
                return null;
            }

            var newToken = tokenService.CreateToken(user);
            var expiresMinutes = int.Parse(jwtSection["ExpiresMinutes"] ?? "60");

            logger.LogInformation("Token refreshed for user {UserId}", userId);

            return new RefreshResponse(newToken, expiresMinutes * 60);
        }
        catch (SecurityTokenException ex)
        {
            logger.LogWarning(ex, "Invalid refresh token provided");
            return null;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unexpected error during token refresh");
            return null;
        }
    }
}
