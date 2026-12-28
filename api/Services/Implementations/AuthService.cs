using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.Common.Security;
using DoubleV.Api.DTOs.Auth;
using DoubleV.Api.Mappings;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IClientRepository _clientRepository;
    private readonly IAuditLogRepository _auditLogRepository;
    private readonly JwtTokenGenerator _jwtTokenGenerator;

    public AuthService(
        IUserRepository userRepository,
        IClientRepository clientRepository,
        IAuditLogRepository auditLogRepository,
        JwtTokenGenerator jwtTokenGenerator)
    {
        _userRepository = userRepository;
        _clientRepository = clientRepository;
        _auditLogRepository = auditLogRepository;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task<LoginResponseDto> LoginAsync(LoginRequestDto request, string? ipAddress)
    {
        string normalizedEmail = request.Email.Trim();
        var user = await _userRepository.GetByEmailAsync(normalizedEmail);
        if (user is null || !PasswordHasher.Verify(request.Password, user.PasswordHash))
        {
            await _auditLogRepository.AddAsync(new AuditLog
            {
                UserId = user?.Id,
                UserEmail = normalizedEmail,
                UserRole = user?.RoleName ?? "Unknown",
                Action = "LoginFailed",
                EntityName = "Users",
                EntityId = user?.Id.ToString(),
                Details = "Failed sign-in attempt (invalid credentials).",
                IpAddress = ipAddress
            });
            throw new AppException("Invalid email address or password.", StatusCodes.Status401Unauthorized);
        }

        if (!user.IsActive)
        {
            throw new AppException("This account is currently deactivated. Contact SuperAdmin.", StatusCodes.Status403Forbidden);
        }

        await _userRepository.UpdateLastLoginAsync(user.Id);
        var client = await _clientRepository.GetByUserIdAsync(user.Id);
        var (token, expiresAt) = _jwtTokenGenerator.Generate(user, client?.Id);

        await _auditLogRepository.AddAsync(new AuditLog
        {
            UserId = user.Id,
            UserEmail = user.Email,
            UserRole = user.RoleName,
            Action = "Login",
            EntityName = "Users",
            EntityId = user.Id.ToString(),
            Details = $"User signed in to {user.RoleName} workspace.",
            IpAddress = ipAddress
        });

        return new LoginResponseDto
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = user.ToAuthUserDto(client)
        };
    }

    public async Task<AuthUserDto> GetCurrentUserAsync(int userId)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new AppException("User not found.", StatusCodes.Status404NotFound);
        var client = await _clientRepository.GetByUserIdAsync(user.Id);
        return user.ToAuthUserDto(client);
    }
}
