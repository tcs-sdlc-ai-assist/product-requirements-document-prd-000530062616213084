using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UserManagementApi.Data;
using UserManagementApi.Dtos;
using UserManagementApi.Models;
using UserManagementApi.Services;

namespace UserManagementApi.Controllers;

[ApiController]
[Route("api/v1/profile")]
[Authorize]
public class ProfileController(
    IUserService userService,
    IUserRepository userRepository,
    ILogService logService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ProfileResponse>> GetProfile()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            return Unauthorized(new ErrorResponse(401, "Invalid token"));
        }

        try
        {
            var user = await userService.GetUserByIdAsync(userId);
            if (user is null)
            {
                return NotFound(new ErrorResponse(404, "User not found"));
            }

            var profile = new ProfileResponse(
                user.Id,
                user.Username,
                user.Aadhaar,
                user.Pan,
                user.City,
                user.Country,
                user.Education,
                user.IsActive,
                user.Role,
                user.CreatedAt,
                user.UpdatedAt);

            return Ok(profile);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new ErrorResponse(400, ex.Message));
        }
    }

    [HttpPut]
    public async Task<ActionResult<ProfileResponse>> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            return Unauthorized(new ErrorResponse(401, "Invalid token"));
        }

        try
        {
            var currentUser = await userService.GetUserByIdAsync(userId);
            if (currentUser is null)
            {
                return NotFound(new ErrorResponse(404, "User not found"));
            }

            var updateRequest = new UpdateUserRequest(
                currentUser.Username,
                null,
                request.Aadhaar,
                request.Pan,
                request.City,
                request.Country,
                request.Education,
                currentUser.Role);

            var updated = await userService.UpdateUserAsync(userId, updateRequest);
            if (updated is null)
            {
                return NotFound(new ErrorResponse(404, "User not found"));
            }

            var profile = new ProfileResponse(
                updated.Id,
                updated.Username,
                updated.Aadhaar,
                updated.Pan,
                updated.City,
                updated.Country,
                updated.Education,
                updated.IsActive,
                updated.Role,
                updated.CreatedAt,
                updated.UpdatedAt);

            return Ok(profile);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ErrorResponse(400, ex.Message));
        }
    }

    [HttpPost("password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            return Unauthorized(new ErrorResponse(401, "Invalid token"));
        }

        try
        {
            var user = await userRepository.GetByIdAsync(userId);
            if (user is null)
            {
                return NotFound(new ErrorResponse(404, "User not found"));
            }

            if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            {
                return BadRequest(new ErrorResponse(400, "Current password is incorrect"));
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            var updated = await userRepository.UpdateAsync(userId, user);
            if (!updated)
            {
                return BadRequest(new ErrorResponse(400, "Failed to update password"));
            }

            await logService.IngestLogAsync(
                userId,
                LogAction.ChangePassword,
                LogStatus.Success,
                "Password changed");

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new ErrorResponse(400, ex.Message));
        }
    }
}
