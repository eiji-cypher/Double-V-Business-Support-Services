using Dapper;
using DoubleV.Api.Database;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;

namespace DoubleV.Api.Repositories.Implementations;

public class ClientRepository : IClientRepository
{
    private readonly IDbConnectionFactory _db;

    public ClientRepository(IDbConnectionFactory db)
    {
        _db = db;
    }

    private const string BaseSelect = """
        SELECT c.Id, c.UserId, c.CompanyName, c.TinNumber, c.RdoCode, c.Industry,
               c.BusinessAddress, c.ContactPerson, c.ContactEmail, c.ContactPhone,
               c.TaxClassification, c.AssignedStaffId, staff.FullName AS AssignedStaffName,
               c.AssignedAdminId, adm.FullName AS AssignedAdminName,
               c.ComplianceRate, c.Status, c.IsArchived, c.CreatedAt,
               v.FiledCount, v.UpcomingCount, v.ActionRequiredCount, v.OpenRequestsCount
        FROM dbo.Clients c
        LEFT JOIN dbo.Users staff ON staff.Id = c.AssignedStaffId
        LEFT JOIN dbo.Users adm   ON adm.Id = c.AssignedAdminId
        LEFT JOIN dbo.vw_ClientComplianceSummary v ON v.ClientId = c.Id
        """;

    public async Task<ClientProfile?> GetByUserIdAsync(int userId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<ClientProfile>(
            $"{BaseSelect} WHERE c.UserId = @UserId AND c.IsArchived = 0",
            new { UserId = userId });
    }

    public async Task<ClientProfile?> GetByIdAsync(int clientId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<ClientProfile>(
            $"{BaseSelect} WHERE c.Id = @ClientId",
            new { ClientId = clientId });
    }

    public async Task<IEnumerable<ClientProfile>> GetAllAsync()
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ClientProfile>($"{BaseSelect} WHERE c.IsArchived = 0 ORDER BY c.CompanyName");
    }

    public async Task<IEnumerable<ClientProfile>> GetByAssignedStaffIdAsync(int staffUserId)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ClientProfile>(
            $"{BaseSelect} WHERE c.AssignedStaffId = @StaffUserId AND c.IsArchived = 0 ORDER BY c.CompanyName",
            new { StaffUserId = staffUserId });
    }

    public async Task<int> CreateAsync(ClientProfile client)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            INSERT INTO dbo.Clients (
                UserId, CompanyName, TinNumber, RdoCode, Industry, BusinessAddress,
                ContactPerson, ContactEmail, ContactPhone, TaxClassification,
                AssignedStaffId, AssignedAdminId, ComplianceRate, Status)
            VALUES (
                @UserId, @CompanyName, @TinNumber, @RdoCode, @Industry, @BusinessAddress,
                @ContactPerson, @ContactEmail, @ContactPhone, @TaxClassification,
                @AssignedStaffId, @AssignedAdminId, @ComplianceRate, @Status);
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """;
        return await conn.ExecuteScalarAsync<int>(sql, client);
    }

    public async Task UpdateAsync(ClientProfile client)
    {
        using var conn = _db.CreateConnection();
        const string sql = """
            UPDATE dbo.Clients
            SET CompanyName = @CompanyName,
                TinNumber = @TinNumber,
                RdoCode = @RdoCode,
                Industry = @Industry,
                BusinessAddress = @BusinessAddress,
                ContactPerson = @ContactPerson,
                ContactEmail = @ContactEmail,
                ContactPhone = @ContactPhone,
                TaxClassification = @TaxClassification,
                AssignedStaffId = @AssignedStaffId,
                AssignedAdminId = @AssignedAdminId,
                ComplianceRate = @ComplianceRate,
                Status = @Status,
                UpdatedAt = SYSUTCDATETIME()
            WHERE Id = @Id
            """;
        await conn.ExecuteAsync(sql, client);
    }

    public async Task AssignStaffAsync(int clientId, int? staffUserId)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync(
            "UPDATE dbo.Clients SET AssignedStaffId = @StaffUserId, UpdatedAt = SYSUTCDATETIME() WHERE Id = @ClientId",
            new { ClientId = clientId, StaffUserId = staffUserId });
    }

    public async Task<IEnumerable<ComplianceTimelineItem>> GetTimelineAsync(int clientId, int fiscalYear)
    {
        using var conn = _db.CreateConnection();
        return await conn.QueryAsync<ComplianceTimelineItem>(
            """
            SELECT Id, ClientId, FiscalYear, MonthNumber, MonthLabel, Status, DueLabel
            FROM dbo.ComplianceTimelines
            WHERE ClientId = @ClientId AND FiscalYear = @FiscalYear
            ORDER BY MonthNumber
            """,
            new { ClientId = clientId, FiscalYear = fiscalYear });
    }
}
