using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class UserRepository : IUserRepository
{
    private readonly IDbConnectionFactory _db;

    public UserRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    private const string BaseSelect = """
        SELECT u.Id, u.RoleId, r.Name AS RoleName, u.Email, u.PasswordHash, u.FullName,
               u.Phone, u.Department, u.AvatarInitials, u.IsActive, u.IsArchived, u.LastLoginAt,
               u.CreatedAt, u.UpdatedAt
        FROM dbo.Users u
        INNER JOIN dbo.Roles r ON r.Id = u.RoleId
        """;

    public async Task<User?> GetByEmailAsync(string email)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<User>(
            $"{BaseSelect} WHERE u.Email = @Email AND u.IsArchived = 0",
            new { Email = email });
    }

    public async Task<bool> EmailExistsAsync(string email, int? excludeUserId = null)
    {
        using var conn = _db.CreateConnection();
        var count = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) FROM dbo.Users WHERE Email = @Email AND (@ExcludeId IS NULL OR Id <> @ExcludeId)",
            new { Email = email, ExcludeId = excludeUserId });
        return count > 0;
    }

    public async Task<User?> GetByIdAsync(int id)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<User>(
            $"{BaseSelect} WHERE u.Id = @Id AND u.IsArchived = 0",
            new { Id = id });
    }

    public async Task<IEnumerable<User>> GetAllAsync(string? roleFilter = null)
    {
        using var conn = _db.CreateConnection();
        if (string.IsNullOrWhiteSpace(roleFilter))
        {
            return await conn.QueryAsync<User>($"{BaseSelect} WHERE u.IsArchived = 0 ORDER BY u.RoleId, u.FullName");
        }

        return await conn.QueryAsync<User>(
            $"{BaseSelect} WHERE u.IsArchived = 0 AND r.Name = @RoleName ORDER BY u.FullName",
            new { RoleName = roleFilter });
    }

    public async Task<int?> GetRoleIdByNameAsync(string roleName)
    {
        using var conn = _db.CreateConnection();
        return await conn.ExecuteScalarAsync<int?>(
            "SELECT Id FROM dbo.Roles WHERE Name = @RoleName",
            new { RoleName = roleName });
    }

    public async Task<int> CreateAsync(User user)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials, IsActive)
            VALUES (@RoleId, @Email, @PasswordHash, @FullName, @Phone, @Department, @AvatarInitials, @IsActive);
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, user);
    }

    public async Task UpdateAsync(User user)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            UPDATE dbo.Users
            SET RoleId = @RoleId,
                Email = @Email,
                PasswordHash = @PasswordHash,
                FullName = @FullName,
                Phone = @Phone,
                Department = @Department,
                AvatarInitials = @AvatarInitials,
                IsActive = @IsActive,
                UpdatedAt = SYSUTCDATETIME()
            WHERE Id = @Id AND IsArchived = 0
            """;
        await conn.ExecuteAsync(sql, user);
    }

    public async Task UpdateLastLoginAsync(int userId)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync(
            "UPDATE dbo.Users SET LastLoginAt = SYSUTCDATETIME(), UpdatedAt = SYSUTCDATETIME() WHERE Id = @UserId AND IsArchived = 0",
            new { UserId = userId });
    }

    public async Task<bool> SetActiveStatusAsync(int userId, bool isActive)
    {
        using var conn = _db.CreateConnection();
        int rows = await conn.ExecuteAsync(
            "UPDATE dbo.Users SET IsActive = @IsActive, UpdatedAt = SYSUTCDATETIME() WHERE Id = @UserId AND IsArchived = 0",
            new { UserId = userId, IsActive = isActive });
        return rows > 0;
    }
}
