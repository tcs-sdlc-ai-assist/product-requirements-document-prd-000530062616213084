using UserManagementApi.Models;

namespace UserManagementApi.Services;

public interface ITokenService
{
    string CreateToken(User user);
}
