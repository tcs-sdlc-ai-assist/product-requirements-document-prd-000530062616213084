using System.ComponentModel.DataAnnotations;

namespace UserManagementApi.Dtos;

public record CreateUserRequest(
    [Required] string Username,
    [Required, MinLength(8)] string Password,
    [Required, RegularExpression(@"^\d{12}$", ErrorMessage = "Aadhaar must be exactly 12 digits")] string Aadhaar,
    [Required, RegularExpression(@"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", ErrorMessage = "PAN must match format AAAAA9999A")] string Pan,
    [Required] string City,
    [Required] string Country,
    [Required] string Education,
    [Required] string Role
);

public record UpdateUserRequest(
    [Required] string Username,
    string? Password,
    [Required, RegularExpression(@"^\d{12}$", ErrorMessage = "Aadhaar must be exactly 12 digits")] string Aadhaar,
    [Required, RegularExpression(@"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", ErrorMessage = "PAN must match format AAAAA9999A")] string Pan,
    [Required] string City,
    [Required] string Country,
    [Required] string Education,
    [Required] string Role
);

public record UserResponse(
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

public class UserListQuery
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? Search { get; set; }
    public string? SortBy { get; set; }
    public string? SortOrder { get; set; } = "asc";
    public string? Country { get; set; }
    public string? Education { get; set; }
    public bool? Status { get; set; }
}
