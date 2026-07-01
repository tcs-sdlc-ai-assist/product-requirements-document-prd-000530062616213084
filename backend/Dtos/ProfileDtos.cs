using System.ComponentModel.DataAnnotations;

namespace UserManagementApi.Dtos;

public record ProfileResponse(
    string Id,
    string Username,
    string Aadhaar,
    string Pan,
    string City,
    string Country,
    string Education,
    bool IsActive,
    string Role,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record UpdateProfileRequest(
    [Required, RegularExpression(@"^\d{12}$", ErrorMessage = "Aadhaar must be exactly 12 digits")] string Aadhaar,
    [Required, RegularExpression(@"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", ErrorMessage = "PAN must match format AAAAA9999A")] string Pan,
    [Required] string City,
    [Required] string Country,
    [Required] string Education
);

public record ChangePasswordRequest(
    [Required] string CurrentPassword,
    [Required, MinLength(8)] string NewPassword
);
