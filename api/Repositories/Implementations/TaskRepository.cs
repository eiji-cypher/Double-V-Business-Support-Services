using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class TaskRepository : ITaskRepository
{
    private readonly IDbConnectionFactory _db;

    public TaskRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    private const string BaseSelect = """
        SELECT t.Id, t.ClientId, c.CompanyName, t.Title, t.Description, t.Category,
               t.Priority, t.Status, t.DueDate, t.AssignedToUserId,
               u.FullName AS AssignedToName, t.CreatedByUserId,
               t.IsCompleted, t.CompletedAt, t.CreatedAt
        FROM dbo.ComplianceTasks t
        INNER JOIN dbo.Clients c ON c.Id = t.ClientId
        LEFT  JOIN dbo.Users u   ON u.Id = t.AssignedToUserId
        """;

    public async Task<IEnumerable<ComplianceTask>> GetByClientAsync(int clientId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ComplianceTask>(
            $"{BaseSelect} WHERE t.ClientId = @ClientId AND t.IsArchived = 0 AND c.IsArchived = 0 ORDER BY t.IsCompleted ASC, t.DueDate ASC",
            new { ClientId = clientId });
    }

    public async Task<IEnumerable<ComplianceTask>> GetByAssignedStaffAsync(int staffUserId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ComplianceTask>(
            $"{BaseSelect} WHERE (c.AssignedStaffId = @StaffUserId OR t.AssignedToUserId = @StaffUserId) AND t.IsArchived = 0 AND c.IsArchived = 0 ORDER BY t.IsCompleted ASC, t.DueDate ASC",
            new { StaffUserId = staffUserId });
    }

    public async Task<IEnumerable<ComplianceTask>> GetAllAsync()
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ComplianceTask>(
            $"{BaseSelect} WHERE t.IsArchived = 0 AND c.IsArchived = 0 ORDER BY t.IsCompleted ASC, t.DueDate ASC");
    }

    public async Task<ComplianceTask?> GetByIdAsync(int id)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<ComplianceTask>(
            $"{BaseSelect} WHERE t.Id = @Id AND t.IsArchived = 0 AND c.IsArchived = 0",
            new { Id = id });
    }

    public async Task<int> CreateAsync(ComplianceTask task)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.ComplianceTasks (
                ClientId, Title, Description, Category, Priority, Status,
                DueDate, AssignedToUserId, CreatedByUserId, IsCompleted)
            VALUES (
                @ClientId, @Title, @Description, @Category, @Priority, @Status,
                @DueDate, @AssignedToUserId, @CreatedByUserId, 0);
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, task);
    }

    public async Task ToggleCompletionAsync(int id, bool isCompleted)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            UPDATE dbo.ComplianceTasks
            SET IsCompleted = @IsCompleted,
                Status = CASE WHEN @IsCompleted = 1 THEN N'Completed' ELSE N'Open' END,
                CompletedAt = CASE WHEN @IsCompleted = 1 THEN SYSUTCDATETIME() ELSE NULL END
            WHERE Id = @Id AND IsArchived = 0
            """;
        await conn.ExecuteAsync(sql, new { Id = id, IsCompleted = isCompleted });
    }
}
