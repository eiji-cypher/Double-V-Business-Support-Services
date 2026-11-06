-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 04: Stored Procedures for Dashboards & Compliance Metrics (T-SQL)
-- =============================================================================

USE [DoubleVTaxComplianceDb];
GO

-- Stored Procedure: Client Dashboard KPIs
CREATE OR ALTER PROCEDURE dbo.sp_GetClientDashboardMetrics
    @ClientId   INT,
    @FiscalYear INT = 2026
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        c.Id AS ClientId,
        c.CompanyName,
        c.ComplianceRate,
        (SELECT COUNT(1)
         FROM dbo.TaxFilings
         WHERE ClientId = @ClientId
           AND FiscalYear = @FiscalYear
           AND Status = N'Filed') AS FiledReturnsYtd,
        (SELECT COUNT(1)
         FROM dbo.TaxFilings
         WHERE ClientId = @ClientId
           AND FiscalYear = @FiscalYear
           AND Status = N'Upcoming') AS UpcomingFilingsCount,
        (SELECT COUNT(1)
         FROM dbo.TaxFilings
         WHERE ClientId = @ClientId
           AND Status IN (N'Action Required', N'Overdue')) AS ActionRequiredCount,
        (SELECT COUNT(1)
         FROM dbo.ComplianceTasks
         WHERE ClientId = @ClientId
           AND IsCompleted = 0) AS OpenRequestsCount
    FROM dbo.Clients c
    WHERE c.Id = @ClientId;
END
GO

-- Stored Procedure: Firm-wide Compliance Overview (Admin & SuperAdmin)
CREATE OR ALTER PROCEDURE dbo.sp_GetFirmComplianceOverview
    @FiscalYear INT = 2026
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        (SELECT COUNT(1) FROM dbo.Clients) AS TotalClients,
        (SELECT ISNULL(AVG(ComplianceRate), 0) FROM dbo.Clients) AS AverageComplianceRate,
        (SELECT COUNT(1) FROM dbo.TaxFilings WHERE FiscalYear = @FiscalYear AND Status = N'Filed') AS TotalFiledReturns,
        (SELECT COUNT(1) FROM dbo.TaxFilings WHERE FiscalYear = @FiscalYear AND Status IN (N'Upcoming', N'In Review')) AS PendingFilings,
        (SELECT COUNT(1) FROM dbo.TaxFilings WHERE Status IN (N'Action Required', N'Overdue')) AS ActionRequiredFilings,
        (SELECT COUNT(1) FROM dbo.ComplianceTasks WHERE IsCompleted = 0) AS OpenClientRequests,
        (SELECT COUNT(1) FROM dbo.Users WHERE IsActive = 1) AS ActiveUsersCount;
END
GO
