using System.ComponentModel.DataAnnotations;

namespace UserManagementApi.Dtos;

public record LoginRequest(
    [Required] string Username,
    [Required, MinLength(6)] string Password
);

public record LoginResponse(
    string Token,
    string RefreshToken,
    string Role,
    int ExpiresIn
);

public record RefreshRequest(
    [Required] string RefreshToken
);

public record RefreshResponse(
    string Token,
    int ExpiresIn
);
