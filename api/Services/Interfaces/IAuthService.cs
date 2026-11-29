using DoubleV.Api.DTOs.Auth;

namespace DoubleV.Api.Services.Interfaces;

public interface IAuthService
{
    Task<LoginResponseDto> LoginAsync(LoginRequestDto request, string? ipAddress);
    Task<AuthUserDto> GetCurrentUserAsync(int userId);
}
