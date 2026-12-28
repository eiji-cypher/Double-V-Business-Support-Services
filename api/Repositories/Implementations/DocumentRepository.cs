using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class DocumentRepository : IDocumentRepository
{
    private readonly IDbConnectionFactory _db;

    public DocumentRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    private const string BaseSelect = """
        SELECT d.Id, d.ClientId, c.CompanyName, d.TaxFilingId, d.FileName,
               d.StoredPath, d.Category, d.FileSizeBytes, d.MimeType, d.Status,
               d.UploadedByUserId, u.FullName AS UploadedByName, d.UploadedAt
        FROM dbo.ClientDocuments d
        INNER JOIN dbo.Clients c ON c.Id = d.ClientId
        INNER JOIN dbo.Users u   ON u.Id = d.UploadedByUserId
        """;

    public async Task<ClientDocument?> GetByIdAsync(int id)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<ClientDocument>(
            $"{BaseSelect} WHERE d.Id = @Id AND d.IsArchived = 0 AND c.IsArchived = 0",
            new { Id = id });
    }

    public async Task<IEnumerable<ClientDocument>> GetByClientAsync(int clientId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ClientDocument>(
            $"{BaseSelect} WHERE d.ClientId = @ClientId AND d.IsArchived = 0 AND c.IsArchived = 0 ORDER BY d.UploadedAt DESC",
            new { ClientId = clientId });
    }

    public async Task<IEnumerable<ClientDocument>> GetByAssignedStaffAsync(int staffUserId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ClientDocument>(
            $"{BaseSelect} WHERE c.AssignedStaffId = @StaffUserId AND d.IsArchived = 0 AND c.IsArchived = 0 ORDER BY d.UploadedAt DESC",
            new { StaffUserId = staffUserId });
    }

    public async Task<IEnumerable<ClientDocument>> GetAllAsync()
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ClientDocument>(
            $"{BaseSelect} WHERE d.IsArchived = 0 AND c.IsArchived = 0 ORDER BY d.UploadedAt DESC");
    }

    public async Task<int> CreateAsync(ClientDocument document)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.ClientDocuments (
                ClientId, TaxFilingId, FileName, StoredPath, Category,
                FileSizeBytes, MimeType, Status, UploadedByUserId)
            VALUES (
                @ClientId, @TaxFilingId, @FileName, @StoredPath, @Category,
                @FileSizeBytes, @MimeType, @Status, @UploadedByUserId);
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, document);
    }

    public async Task<bool> UpdateStatusAsync(int id, string status)
    {
        using var conn = _db.CreateConnection();
        int rows = await conn.ExecuteAsync(
            "UPDATE dbo.ClientDocuments SET Status = @Status WHERE Id = @Id AND IsArchived = 0",
            new { Id = id, Status = status });
        return rows > 0;
    }
}
