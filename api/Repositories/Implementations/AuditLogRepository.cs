using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class AuditLogRepository : IAuditLogRepository
{
    private readonly IDbConnectionFactory _db;

    public AuditLogRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task AddAsync(AuditLog log)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.AuditLogs (UserId, UserEmail, UserRole, Action, EntityName, EntityId, Details, IpAddress)
            VALUES (@UserId, @UserEmail, @UserRole, @Action, @EntityName, @EntityId, @Details, @IpAddress);
            """;
        await conn.ExecuteAsync(sql, log);
    }

    public async Task<IEnumerable<AuditLog>> GetRecentAsync(int take = 50)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<AuditLog>(
            "SELECT TOP (@Take) Id, UserId, UserEmail, UserRole, Action, EntityName, EntityId, Details, IpAddress, CreatedAt FROM dbo.AuditLogs ORDER BY CreatedAt DESC",
            new { Take = take });
    }
}
