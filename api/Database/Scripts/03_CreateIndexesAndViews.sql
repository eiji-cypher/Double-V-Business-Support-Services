-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 03: Indexes and Reporting Views (T-SQL)
-- =============================================================================

USE [DoubleVTaxComplianceDb];
GO

-- Helpful Performance Indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_RoleId' AND object_id = OBJECT_ID(N'dbo.Users'))
    CREATE INDEX IX_Users_RoleId ON dbo.Users(RoleId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Clients_AssignedStaffId' AND object_id = OBJECT_ID(N'dbo.Clients'))
    CREATE INDEX IX_Clients_AssignedStaffId ON dbo.Clients(AssignedStaffId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_TaxFilings_Client_Status_DueDate' AND object_id = OBJECT_ID(N'dbo.TaxFilings'))
    CREATE INDEX IX_TaxFilings_Client_Status_DueDate ON dbo.TaxFilings(ClientId, Status, DueDate);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ComplianceTasks_Client_Status' AND object_id = OBJECT_ID(N'dbo.ComplianceTasks'))
    CREATE INDEX IX_ComplianceTasks_Client_Status ON dbo.ComplianceTasks(ClientId, Status, DueDate);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_CreatedAt' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
    CREATE INDEX IX_AuditLogs_CreatedAt ON dbo.AuditLogs(CreatedAt DESC);
GO

-- View: Detailed Tax Filings with Client & Form Names
CREATE OR ALTER VIEW dbo.vw_TaxFilingDetails
AS
SELECT
    tf.Id,
    tf.ClientId,
    c.CompanyName,
    c.TinNumber,
    tf.TaxFormTypeId,
    ft.FormCode,
    ft.FormName,
    ft.Frequency,
    tf.FiscalYear,
    tf.PeriodLabel,
    tf.DueDate,
    tf.SubmittedAt,
    tf.Status,
    tf.ReferenceNumber,
    tf.TaxDueAmount,
    tf.PreparedByUserId,
    prep.FullName AS PreparedByName,
    tf.ApprovedByUserId,
    appr.FullName AS ApprovedByName,
    tf.Remarks,
    tf.UpdatedAt
FROM dbo.TaxFilings tf
INNER JOIN dbo.Clients c       ON c.Id = tf.ClientId
INNER JOIN dbo.TaxFormTypes ft ON ft.Id = tf.TaxFormTypeId
LEFT  JOIN dbo.Users prep      ON prep.Id = tf.PreparedByUserId
LEFT  JOIN dbo.Users appr      ON appr.Id = tf.ApprovedByUserId;
GO

-- View: Client Compliance Summary for Admin / Staff / SuperAdmin Grids
CREATE OR ALTER VIEW dbo.vw_ClientComplianceSummary
AS
SELECT
    c.Id AS ClientId,
    c.CompanyName,
    c.TinNumber,
    c.RdoCode,
    c.Industry,
    c.TaxClassification,
    c.ComplianceRate,
    c.Status,
    c.AssignedStaffId,
    staff.FullName AS AssignedStaffName,
    c.AssignedAdminId,
    adm.FullName   AS AssignedAdminName,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.Status = N'Filed') AS FiledCount,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.Status IN (N'Upcoming', N'Scheduled', N'In Review')) AS UpcomingCount,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.Status IN (N'Action Required', N'Overdue')) AS ActionRequiredCount,
    (SELECT COUNT(1) FROM dbo.ComplianceTasks ct WHERE ct.ClientId = c.Id AND ct.IsCompleted = 0) AS OpenRequestsCount
FROM dbo.Clients c
LEFT JOIN dbo.Users staff ON staff.Id = c.AssignedStaffId
LEFT JOIN dbo.Users adm   ON adm.Id   = c.AssignedAdminId;
GO
