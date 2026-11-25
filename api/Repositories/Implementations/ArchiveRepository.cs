using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class ArchiveRepository : IArchiveRepository
{
    private readonly IDbConnectionFactory _db;

    public ArchiveRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<IEnumerable<ArchivedRecord>> GetArchivedRecordsAsync(string? entityType = null)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            SELECT * FROM (
                SELECT N'User' AS EntityType, u.Id AS EntityId,
                       u.FullName AS Title, u.Email + N' (' + r.Name + N')' AS Subtitle,
                       u.ArchivedAt, ab.FullName AS ArchivedByName, u.ArchiveReason
                FROM dbo.Users u
                INNER JOIN dbo.Roles r ON r.Id = u.RoleId
                LEFT  JOIN dbo.Users ab ON ab.Id = u.ArchivedByUserId
                WHERE u.IsArchived = 1

                UNION ALL

                SELECT N'Client' AS EntityType, c.Id AS EntityId,
                       c.CompanyName AS Title, N'TIN ' + c.TinNumber + N' · ' + c.RdoCode AS Subtitle,
                       c.ArchivedAt, ab.FullName AS ArchivedByName, c.ArchiveReason
                FROM dbo.Clients c
                LEFT JOIN dbo.Users ab ON ab.Id = c.ArchivedByUserId
                WHERE c.IsArchived = 1

                UNION ALL

                SELECT N'TaxFiling' AS EntityType, tf.Id AS EntityId,
                       ft.FormName + N' (BIR ' + ft.FormCode + N')' AS Title,
                       c.CompanyName + N' · ' + tf.PeriodLabel AS Subtitle,
                       tf.ArchivedAt, ab.FullName AS ArchivedByName, tf.ArchiveReason
                FROM dbo.TaxFilings tf
                INNER JOIN dbo.Clients c ON c.Id = tf.ClientId
                INNER JOIN dbo.TaxFormTypes ft ON ft.Id = tf.TaxFormTypeId
                LEFT  JOIN dbo.Users ab ON ab.Id = tf.ArchivedByUserId
                WHERE tf.IsArchived = 1

                UNION ALL

                SELECT N'ComplianceTask' AS EntityType, t.Id AS EntityId,
                       t.Title AS Title, c.CompanyName + N' · ' + t.Category AS Subtitle,
                       t.ArchivedAt, ab.FullName AS ArchivedByName, t.ArchiveReason
                FROM dbo.ComplianceTasks t
                INNER JOIN dbo.Clients c ON c.Id = t.ClientId
                LEFT  JOIN dbo.Users ab ON ab.Id = t.ArchivedByUserId
                WHERE t.IsArchived = 1

                UNION ALL

                SELECT N'ClientDocument' AS EntityType, d.Id AS EntityId,
                       d.FileName AS Title, c.CompanyName + N' · ' + d.Category AS Subtitle,
                       d.ArchivedAt, ab.FullName AS ArchivedByName, d.ArchiveReason
                FROM dbo.ClientDocuments d
                INNER JOIN dbo.Clients c ON c.Id = d.ClientId
                LEFT  JOIN dbo.Users ab ON ab.Id = d.ArchivedByUserId
                WHERE d.IsArchived = 1
            ) archived
            WHERE (@EntityType IS NULL OR archived.EntityType = @EntityType)
            ORDER BY archived.ArchivedAt DESC
            """;

        return await conn.QueryAsync<ArchivedRecord>(sql, new { EntityType = entityType });
    }

    public async Task<bool> ArchiveEntityAsync(string entityType, int entityId, int actorUserId, string? reason)
    {
        string? tableName = ResolveTable(entityType);
        if (tableName is null) return false;

        using var conn = _db.CreateConnection();
        string extraSet = tableName == "dbo.Users" ? ", IsActive = 0" : string.Empty;
        string sql = $"""
            UPDATE {tableName}
            SET IsArchived = 1,
                ArchivedAt = SYSUTCDATETIME(),
                ArchivedByUserId = @ActorUserId,
                ArchiveReason = @Reason{extraSet}
            WHERE Id = @EntityId AND IsArchived = 0
            """;
        int rows = await conn.ExecuteAsync(sql, new { EntityId = entityId, ActorUserId = actorUserId, Reason = reason });
        return rows > 0;
    }

    public async Task<bool> RestoreEntityAsync(string entityType, int entityId)
    {
        string? tableName = ResolveTable(entityType);
        if (tableName is null) return false;

        using var conn = _db.CreateConnection();
        string extraSet = tableName == "dbo.Users" ? ", IsActive = 1" : string.Empty;
        string sql = $"""
            UPDATE {tableName}
            SET IsArchived = 0,
                ArchivedAt = NULL,
                ArchivedByUserId = NULL,
                ArchiveReason = NULL{extraSet}
            WHERE Id = @EntityId AND IsArchived = 1
            """;
        int rows = await conn.ExecuteAsync(sql, new { EntityId = entityId });
        return rows > 0;
    }

    private static string? ResolveTable(string entityType) => entityType switch
    {
        "User" => "dbo.Users",
        "Client" => "dbo.Clients",
        "TaxFiling" => "dbo.TaxFilings",
        "ComplianceTask" => "dbo.ComplianceTasks",
        "ClientDocument" => "dbo.ClientDocuments",
        _ => null
    };
}
