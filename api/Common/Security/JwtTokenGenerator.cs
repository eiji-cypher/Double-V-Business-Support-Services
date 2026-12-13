using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DoubleV.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace DoubleV.Api.Common.Security;

public class JwtTokenGenerator
{
    private readonly IConfiguration _configuration;

    public JwtTokenGenerator(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public (string Token, DateTime ExpiresAt) Generate(User user, int? clientId)
    {
        string secret = _configuration["Jwt:Secret"]
            ?? throw new InvalidOperationException("Jwt:Secret is not configured.");
        string issuer = _configuration["Jwt:Issuer"] ?? "DoubleV.Api";
        string audience = _configuration["Jwt:Audience"] ?? "DoubleV.Web";
        int expirationMinutes = int.TryParse(_configuration["Jwt:ExpirationMinutes"], out int mins) ? mins : 480;

        DateTime expiresAt = DateTime.UtcNow.AddMinutes(expirationMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.RoleName),
            new("initials", user.AvatarInitials)
        };

        if (clientId.HasValue)
        {
            claims.Add(new Claim("clientId", clientId.Value.ToString()));
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
