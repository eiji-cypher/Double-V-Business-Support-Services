-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 07: Hardening, Active-View Soft-Delete Filtering, BIR Domain Fixes & Indexes
-- Idempotent: Safe to execute multiple times on DoubleVTaxComplianceDb.
-- =============================================================================

USE [DoubleVTaxComplianceDb];
GO

-- 1. Refresh vw_TaxFilingDetails so archived filings and archived clients are excluded
CREATE OR ALTER VIEW dbo.vw_TaxFilingDetails AS
SELECT
    f.Id,
    f.ClientId,
    c.CompanyName,
    c.TinNumber,
    c.RdoCode,
    f.TaxFormTypeId,
    t.FormCode,
    t.FormName,
    t.Frequency,
    f.FiscalYear,
    f.PeriodLabel,
    f.DueDate,
    f.SubmittedAt,
    f.Status,
    f.ReferenceNumber,
    f.TaxDueAmount,
    f.PreparedByUserId,
    prep.FullName AS PreparedByName,
    f.ApprovedByUserId,
    appr.FullName AS ApprovedByName,
    f.Remarks,
    f.IsArchived,
    f.ArchivedAt,
    f.ArchiveReason,
    f.CreatedAt,
    f.UpdatedAt
FROM dbo.TaxFilings f
INNER JOIN dbo.Clients c      ON c.Id = f.ClientId
INNER JOIN dbo.TaxFormTypes t ON t.Id = f.TaxFormTypeId
LEFT  JOIN dbo.Users prep     ON prep.Id = f.PreparedByUserId
LEFT  JOIN dbo.Users appr     ON appr.Id = f.ApprovedByUserId
WHERE f.IsArchived = 0
  AND c.IsArchived = 0;
GO

-- 2. Refresh vw_ClientComplianceSummary so archived clients, filings, and tasks are excluded
CREATE OR ALTER VIEW dbo.vw_ClientComplianceSummary AS
SELECT
    c.Id AS ClientId,
    c.CompanyName,
    c.TinNumber,
    c.RdoCode,
    c.Status,
    c.ComplianceRate,
    c.AssignedStaffId,
    staff.FullName AS AssignedStaffName,
    c.AssignedAdminId,
    adm.FullName AS AssignedAdminName,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf
      WHERE tf.ClientId = c.Id AND tf.IsArchived = 0 AND tf.Status = N'Filed') AS FiledCount,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf
      WHERE tf.ClientId = c.Id AND tf.IsArchived = 0 AND tf.Status IN (N'Upcoming', N'Scheduled', N'In Review')) AS UpcomingCount,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf
      WHERE tf.ClientId = c.Id AND tf.IsArchived = 0 AND tf.Status IN (N'Action Required', N'Overdue')) AS ActionRequiredCount,
    (SELECT COUNT(1) FROM dbo.ComplianceTasks ct
      WHERE ct.ClientId = c.Id AND ct.IsArchived = 0 AND ct.IsCompleted = 0) AS OpenRequestsCount
FROM dbo.Clients c
LEFT JOIN dbo.Users staff ON staff.Id = c.AssignedStaffId
LEFT JOIN dbo.Users adm   ON adm.Id = c.AssignedAdminId
WHERE c.IsArchived = 0;
GO

-- 3. Refresh Stored Procedures to respect soft-delete (IsArchived = 0)
CREATE OR ALTER PROCEDURE dbo.sp_GetClientDashboardMetrics
    @ClientId   INT,
    @FiscalYear INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @FiscalYear IS NULL SET @FiscalYear = YEAR(SYSUTCDATETIME());

    SELECT
        c.Id AS ClientId,
        c.CompanyName,
        c.ComplianceRate,
        (SELECT COUNT(1) FROM dbo.TaxFilings
          WHERE ClientId = @ClientId AND FiscalYear = @FiscalYear AND IsArchived = 0 AND Status = N'Filed') AS FiledReturnsYtd,
        (SELECT COUNT(1) FROM dbo.TaxFilings
          WHERE ClientId = @ClientId AND FiscalYear = @FiscalYear AND IsArchived = 0 AND Status IN (N'Upcoming', N'Scheduled', N'In Review')) AS UpcomingFilingsCount,
        (SELECT COUNT(1) FROM dbo.TaxFilings
          WHERE ClientId = @ClientId AND FiscalYear = @FiscalYear AND IsArchived = 0 AND Status IN (N'Action Required', N'Overdue')) AS ActionRequiredCount,
        (SELECT COUNT(1) FROM dbo.ComplianceTasks
          WHERE ClientId = @ClientId AND IsArchived = 0 AND IsCompleted = 0) AS OpenRequestsCount
    FROM dbo.Clients c
    WHERE c.Id = @ClientId AND c.IsArchived = 0;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetFirmComplianceOverview
    @FiscalYear INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @FiscalYear IS NULL SET @FiscalYear = YEAR(SYSUTCDATETIME());

    SELECT
        (SELECT COUNT(1) FROM dbo.Clients WHERE IsArchived = 0) AS TotalClients,
        (SELECT ISNULL(AVG(ComplianceRate), 0) FROM dbo.Clients WHERE IsArchived = 0) AS AverageComplianceRate,
        (SELECT COUNT(1) FROM dbo.TaxFilings tf INNER JOIN dbo.Clients c ON c.Id = tf.ClientId
          WHERE tf.FiscalYear = @FiscalYear AND tf.IsArchived = 0 AND c.IsArchived = 0 AND tf.Status = N'Filed') AS TotalFiledReturns,
        (SELECT COUNT(1) FROM dbo.TaxFilings tf INNER JOIN dbo.Clients c ON c.Id = tf.ClientId
          WHERE tf.FiscalYear = @FiscalYear AND tf.IsArchived = 0 AND c.IsArchived = 0 AND tf.Status IN (N'Upcoming', N'Scheduled', N'In Review')) AS PendingFilings,
        (SELECT COUNT(1) FROM dbo.TaxFilings tf INNER JOIN dbo.Clients c ON c.Id = tf.ClientId
          WHERE tf.FiscalYear = @FiscalYear AND tf.IsArchived = 0 AND c.IsArchived = 0 AND tf.Status IN (N'Action Required', N'Overdue')) AS ActionRequiredFilings,
        (SELECT COUNT(1) FROM dbo.ComplianceTasks ct INNER JOIN dbo.Clients c ON c.Id = ct.ClientId
          WHERE ct.IsArchived = 0 AND c.IsArchived = 0 AND ct.IsCompleted = 0) AS OpenClientRequests,
        (SELECT COUNT(1) FROM dbo.Users WHERE IsActive = 1 AND IsArchived = 0) AS ActiveUsers;
END
GO

-- 4. BIR Domain Metadata Fixes (statutory deadlines per Philippine BIR rules)
UPDATE dbo.TaxFormTypes
SET DefaultDueDay = 30,
    Description = N'Quarterly Remittance Return of Creditable Income Taxes Withheld (Expanded) — due on or before the last day of the month following quarter close'
WHERE FormCode = N'1601EQ' AND DefaultDueDay = 25;

UPDATE dbo.TaxFormTypes
SET Description = N'Legacy Monthly EWT Return (superseded by BIR Forms 0619-E and 1601-EQ under TRAIN Law)'
WHERE FormCode = N'1601E' AND Description NOT LIKE N'Legacy%';
GO

-- 5. Seed Data Hygiene: fix Elena Navarro's initials and ensure full 12-month timelines
UPDATE dbo.Users
SET AvatarInitials = N'EN', UpdatedAt = SYSUTCDATETIME()
WHERE Email = N'client@acme.ph' AND AvatarInitials = N'DV';

DECLARE @Months TABLE (MonthNumber INT, MonthLabel NVARCHAR(10), DefaultDue NVARCHAR(40));
INSERT INTO @Months (MonthNumber, MonthLabel, DefaultDue)
VALUES
    (1, N'Jan', N'Filed'),
    (2, N'Feb', N'Filed'),
    (3, N'Mar', N'Filed'),
    (4, N'Apr', N'Filed'),
    (5, N'May', N'Filed'),
    (6, N'Jun', N'Filed'),
    (7, N'Jul', N'Due Jul 25'),
    (8, N'Aug', N'Due Aug 25'),
    (9, N'Sep', N'Due Sep 25'),
    (10, N'Oct', N'Due Oct 25'),
    (11, N'Nov', N'Due Nov 25'),
    (12, N'Dec', N'Due Dec 25');

INSERT INTO dbo.ComplianceTimelines (ClientId, FiscalYear, MonthNumber, MonthLabel, Status, DueLabel)
SELECT
    c.Id,
    2026,
    m.MonthNumber,
    m.MonthLabel,
    CASE WHEN m.MonthNumber <= 6 THEN N'Filed' ELSE N'Upcoming' END,
    m.DefaultDue
FROM dbo.Clients c
CROSS JOIN @Months m
WHERE c.IsArchived = 0
  AND NOT EXISTS (
      SELECT 1 FROM dbo.ComplianceTimelines ct
      WHERE ct.ClientId = c.Id AND ct.FiscalYear = 2026 AND ct.MonthNumber = m.MonthNumber
  );
GO

-- 6. Additional Performance Indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ClientDocuments_ClientId_IsArchived')
    CREATE INDEX IX_ClientDocuments_ClientId_IsArchived ON dbo.ClientDocuments (ClientId, IsArchived);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ProfileChangeRequests_RequesterUserId')
    CREATE INDEX IX_ProfileChangeRequests_RequesterUserId ON dbo.ProfileChangeRequests (RequesterUserId, CreatedAt DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ComplianceTasks_AssignedToUserId')
    CREATE INDEX IX_ComplianceTasks_AssignedToUserId ON dbo.ComplianceTasks (AssignedToUserId, IsArchived);
GO

-- 7. Data Integrity CHECK Constraints (idempotent)
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Clients_ComplianceRate')
    ALTER TABLE dbo.Clients ADD CONSTRAINT CK_Clients_ComplianceRate CHECK (ComplianceRate >= 0 AND ComplianceRate <= 100);

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_TaxFilings_TaxDueAmount')
    ALTER TABLE dbo.TaxFilings ADD CONSTRAINT CK_TaxFilings_TaxDueAmount CHECK (TaxDueAmount >= 0);

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_ClientDocuments_FileSizeBytes')
    ALTER TABLE dbo.ClientDocuments ADD CONSTRAINT CK_ClientDocuments_FileSizeBytes CHECK (FileSizeBytes >= 0);
GO

PRINT 'Script 07 (Hardening, Active Views, BIR Domain Fixes & Indexes) applied successfully.';
GO

