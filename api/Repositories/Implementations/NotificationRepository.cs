using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class NotificationRepository : INotificationRepository
{
    private readonly IDbConnectionFactory _db;

    public NotificationRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<IEnumerable<Notification>> GetByUserIdAsync(int userId, int take = 100)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<Notification>(
            """
            SELECT TOP (@Take) Id, UserId, Title, Message, Category, IsRead, ReadAt, CreatedAt
            FROM dbo.Notifications
            WHERE UserId = @UserId
            ORDER BY CreatedAt DESC, Id DESC
            """,
            new { UserId = userId, Take = take });
    }

    public async Task<int> GetUnreadCountAsync(int userId)
    {
        using var conn = _db.CreateConnection();
        return await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) FROM dbo.Notifications WHERE UserId = @UserId AND IsRead = 0",
            new { UserId = userId });
    }

    public async Task<int> CreateAsync(Notification notification)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.Notifications (UserId, Title, Message, Category, IsRead)
            VALUES (@UserId, @Title, @Message, @Category, 0);
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, notification);
    }

    public async Task CreateForRolesAsync(IEnumerable<string> roles, string title, string message, string category)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.Notifications (UserId, Title, Message, Category, IsRead)
            SELECT u.Id, @Title, @Message, @Category, 0
            FROM dbo.Users u
            INNER JOIN dbo.Roles r ON r.Id = u.RoleId
            WHERE r.Name IN @Roles
              AND u.IsActive = 1
              AND u.IsArchived = 0;
            """;
        await conn.ExecuteAsync(sql, new { Roles = roles.ToArray(), Title = title, Message = message, Category = category });
    }

    public async Task<bool> SetReadStatusAsync(int notificationId, int userId, bool isRead)
    {
        using var conn = _db.CreateConnection();
        int rows = await conn.ExecuteAsync(
            """
            UPDATE dbo.Notifications
            SET IsRead = @IsRead,
                ReadAt = CASE WHEN @IsRead = 1 THEN SYSUTCDATETIME() ELSE NULL END
            WHERE Id = @Id AND UserId = @UserId
            """,
            new { Id = notificationId, UserId = userId, IsRead = isRead });
        return rows > 0;
    }

    public async Task MarkAllAsReadAsync(int userId)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync(
            """
            UPDATE dbo.Notifications
            SET IsRead = 1, ReadAt = SYSUTCDATETIME()
            WHERE UserId = @UserId AND IsRead = 0
            """,
            new { UserId = userId });
    }
}
