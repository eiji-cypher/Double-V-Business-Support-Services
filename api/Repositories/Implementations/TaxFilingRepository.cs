using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class TaxFilingRepository : ITaxFilingRepository
{
    private readonly IDbConnectionFactory _db;

    public TaxFilingRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<IEnumerable<TaxFiling>> GetByClientAsync(int clientId, int? fiscalYear = null)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            SELECT * FROM dbo.vw_TaxFilingDetails
            WHERE ClientId = @ClientId
              AND (@FiscalYear IS NULL OR FiscalYear = @FiscalYear)
            ORDER BY DueDate ASC, Id DESC
            """;
        return await conn.QueryAsync<TaxFiling>(sql, new { ClientId = clientId, FiscalYear = fiscalYear });
    }

    public async Task<IEnumerable<TaxFiling>> GetByAssignedStaffAsync(int staffUserId, int? fiscalYear = null)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            SELECT v.*
            FROM dbo.vw_TaxFilingDetails v
            INNER JOIN dbo.Clients c ON c.Id = v.ClientId
            WHERE c.AssignedStaffId = @StaffUserId
              AND (@FiscalYear IS NULL OR v.FiscalYear = @FiscalYear)
            ORDER BY v.DueDate ASC
            """;
        return await conn.QueryAsync<TaxFiling>(sql, new { StaffUserId = staffUserId, FiscalYear = fiscalYear });
    }

    public async Task<IEnumerable<TaxFiling>> GetAllAsync(int? fiscalYear = null, string? status = null)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            SELECT * FROM dbo.vw_TaxFilingDetails
            WHERE (@FiscalYear IS NULL OR FiscalYear = @FiscalYear)
              AND (@Status IS NULL OR Status = @Status)
            ORDER BY DueDate ASC
            """;
        return await conn.QueryAsync<TaxFiling>(sql, new { FiscalYear = fiscalYear, Status = status });
    }

    public async Task<TaxFiling?> GetByIdAsync(int id)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<TaxFiling>(
            "SELECT * FROM dbo.vw_TaxFilingDetails WHERE Id = @Id",
            new { Id = id });
    }

    public async Task<bool> TaxFormTypeExistsAsync(int taxFormTypeId)
    {
        using var conn = _db.CreateConnection();
        var count = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) FROM dbo.TaxFormTypes WHERE Id = @Id AND IsActive = 1",
            new { Id = taxFormTypeId });
        return count > 0;
    }

    public async Task<int> CreateAsync(TaxFiling filing)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.TaxFilings (
                ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate,
                Status, TaxDueAmount, PreparedByUserId, Remarks)
            VALUES (
                @ClientId, @TaxFormTypeId, @FiscalYear, @PeriodLabel, @DueDate,
                @Status, @TaxDueAmount, @PreparedByUserId, @Remarks);
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, filing);
    }

    public async Task<bool> UpdateStatusAsync(int id, string status, string? referenceNumber, string? remarks, int? approvedByUserId)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            UPDATE dbo.TaxFilings
            SET Status = @Status,
                ReferenceNumber = CASE
                    WHEN @ReferenceNumber IS NOT NULL THEN @ReferenceNumber
                    WHEN @Status <> N'Filed' THEN NULL
                    ELSE ReferenceNumber
                END,
                Remarks = COALESCE(@Remarks, Remarks),
                SubmittedAt = CASE
                    WHEN @Status = N'Filed' THEN COALESCE(SubmittedAt, SYSUTCDATETIME())
                    ELSE NULL
                END,
                ApprovedByUserId = CASE
                    WHEN @Status = N'Filed' THEN COALESCE(@ApprovedByUserId, ApprovedByUserId)
                    ELSE NULL
                END,
                UpdatedAt = SYSUTCDATETIME()
            WHERE Id = @Id AND IsArchived = 0
            """;
        int rows = await conn.ExecuteAsync(sql, new
        {
            Id = id,
            Status = status,
            ReferenceNumber = referenceNumber,
            Remarks = remarks,
            ApprovedByUserId = approvedByUserId
        });
        return rows > 0;
    }

    public async Task<IEnumerable<TaxFormType>> GetTaxFormTypesAsync()
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<TaxFormType>(
            "SELECT Id, FormCode, FormName, Frequency, DefaultDueDay, Description, IsActive FROM dbo.TaxFormTypes ORDER BY FormCode");
    }
}
