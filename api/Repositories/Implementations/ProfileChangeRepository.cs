using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class ProfileChangeRepository : IProfileChangeRepository
{
    private readonly IDbConnectionFactory _db;

    public ProfileChangeRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    private const string BaseSelect = """
        SELECT p.Id, p.RequesterUserId, req.FullName AS RequesterName, req.Email AS RequesterEmail,
               p.RequesterRole, p.TargetClientId, c.CompanyName,
               p.CurrentValuesJson, p.ProposedValuesJson, p.Status,
               p.ReviewerUserId, rev.FullName AS ReviewerName, p.ReviewNotes,
               p.CreatedAt, p.ReviewedAt
        FROM dbo.ProfileChangeRequests p
        INNER JOIN dbo.Users req ON req.Id = p.RequesterUserId
        LEFT  JOIN dbo.Users rev ON rev.Id = p.ReviewerUserId
        LEFT  JOIN dbo.Clients c ON c.Id = p.TargetClientId
        """;

    public async Task<int> CreateAsync(ProfileChangeRequest request)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.ProfileChangeRequests (
                RequesterUserId, RequesterRole, TargetClientId,
                CurrentValuesJson, ProposedValuesJson, Status)
            VALUES (
                @RequesterUserId, @RequesterRole, @TargetClientId,
                @CurrentValuesJson, @ProposedValuesJson, N'Pending');
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, request);
    }

    public async Task<ProfileChangeRequest?> GetByIdAsync(int id)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<ProfileChangeRequest>(
            $"{BaseSelect} WHERE p.Id = @Id",
            new { Id = id });
    }

    public async Task<IEnumerable<ProfileChangeRequest>> GetByRequesterAsync(int userId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ProfileChangeRequest>(
            $"{BaseSelect} WHERE p.RequesterUserId = @UserId ORDER BY p.CreatedAt DESC",
            new { UserId = userId });
    }

    public async Task<IEnumerable<ProfileChangeRequest>> GetAllAsync(string? status = null)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ProfileChangeRequest>(
            $"{BaseSelect} WHERE (@Status IS NULL OR p.Status = @Status) ORDER BY CASE WHEN p.Status = N'Pending' THEN 0 ELSE 1 END, p.CreatedAt DESC",
            new { Status = status });
    }

    public async Task<bool> UpdateReviewAsync(int id, string status, int reviewerUserId, string? reviewNotes)
    {
        using var conn = _db.CreateConnection();
        int rows = await conn.ExecuteAsync(
            """
            UPDATE dbo.ProfileChangeRequests
            SET Status = @Status,
                ReviewerUserId = @ReviewerUserId,
                ReviewNotes = @ReviewNotes,
                ReviewedAt = SYSUTCDATETIME()
            WHERE Id = @Id AND Status = N'Pending'
            """,
            new { Id = id, Status = status, ReviewerUserId = reviewerUserId, ReviewNotes = reviewNotes });
        return rows > 0;
    }
}
