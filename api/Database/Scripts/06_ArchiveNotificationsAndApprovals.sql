-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 06: Soft-Delete Archive Columns, Notifications & Profile Approval Queue
-- =============================================================================

USE [DoubleVTaxComplianceDb];
GO

-- 1. Add Soft-Delete / Archive Columns across core tables (so nothing is ever permanently lost by accident)
IF COL_LENGTH('dbo.Users', 'IsArchived') IS NULL
BEGIN
    ALTER TABLE dbo.Users ADD
        IsArchived       BIT           NOT NULL CONSTRAINT DF_Users_IsArchived DEFAULT 0,
        ArchivedAt       DATETIME2(0)  NULL,
        ArchivedByUserId INT           NULL,
        ArchiveReason    NVARCHAR(300) NULL;
END
GO

IF COL_LENGTH('dbo.Clients', 'IsArchived') IS NULL
BEGIN
    ALTER TABLE dbo.Clients ADD
        IsArchived       BIT           NOT NULL CONSTRAINT DF_Clients_IsArchived DEFAULT 0,
        ArchivedAt       DATETIME2(0)  NULL,
        ArchivedByUserId INT           NULL,
        ArchiveReason    NVARCHAR(300) NULL;
END
GO

IF COL_LENGTH('dbo.TaxFilings', 'IsArchived') IS NULL
BEGIN
    ALTER TABLE dbo.TaxFilings ADD
        IsArchived       BIT           NOT NULL CONSTRAINT DF_TaxFilings_IsArchived DEFAULT 0,
        ArchivedAt       DATETIME2(0)  NULL,
        ArchivedByUserId INT           NULL,
        ArchiveReason    NVARCHAR(300) NULL;
END
GO

IF COL_LENGTH('dbo.ComplianceTasks', 'IsArchived') IS NULL
BEGIN
    ALTER TABLE dbo.ComplianceTasks ADD
        IsArchived       BIT           NOT NULL CONSTRAINT DF_ComplianceTasks_IsArchived DEFAULT 0,
        ArchivedAt       DATETIME2(0)  NULL,
        ArchivedByUserId INT           NULL,
        ArchiveReason    NVARCHAR(300) NULL;
END
GO

IF COL_LENGTH('dbo.ClientDocuments', 'IsArchived') IS NULL
BEGIN
    ALTER TABLE dbo.ClientDocuments ADD
        IsArchived       BIT           NOT NULL CONSTRAINT DF_ClientDocuments_IsArchived DEFAULT 0,
        ArchivedAt       DATETIME2(0)  NULL,
        ArchivedByUserId INT           NULL,
        ArchiveReason    NVARCHAR(300) NULL;
END
GO

-- 2. Refresh Reporting Views so archived records are excluded from active dashboards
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
    tf.UpdatedAt,
    tf.IsArchived,
    tf.ArchivedAt,
    tf.ArchiveReason
FROM dbo.TaxFilings tf
INNER JOIN dbo.Clients c       ON c.Id = tf.ClientId
INNER JOIN dbo.TaxFormTypes ft ON ft.Id = tf.TaxFormTypeId
LEFT  JOIN dbo.Users prep      ON prep.Id = tf.PreparedByUserId
LEFT  JOIN dbo.Users appr      ON appr.Id = tf.ApprovedByUserId;
GO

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
    c.IsArchived,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.IsArchived = 0 AND tf.Status = N'Filed') AS FiledCount,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.IsArchived = 0 AND tf.Status IN (N'Upcoming', N'Scheduled', N'In Review')) AS UpcomingCount,
    (SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.IsArchived = 0 AND tf.Status IN (N'Action Required', N'Overdue')) AS ActionRequiredCount,
    (SELECT COUNT(1) FROM dbo.ComplianceTasks ct WHERE ct.ClientId = c.Id AND ct.IsArchived = 0 AND ct.IsCompleted = 0) AS OpenRequestsCount
FROM dbo.Clients c
LEFT JOIN dbo.Users staff ON staff.Id = c.AssignedStaffId
LEFT JOIN dbo.Users adm   ON adm.Id   = c.AssignedAdminId;
GO

-- 3. Notifications Table (Supports read/unread toggle, mark all read, and full notification center)
IF OBJECT_ID(N'dbo.Notifications', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Notifications (
        Id        INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId    INT               NOT NULL,
        Title     NVARCHAR(160)     NOT NULL,
        Message   NVARCHAR(500)     NOT NULL,
        Category  NVARCHAR(50)      NOT NULL CONSTRAINT DF_Notifications_Category DEFAULT N'System',
        IsRead    BIT               NOT NULL CONSTRAINT DF_Notifications_IsRead DEFAULT 0,
        ReadAt    DATETIME2(0)      NULL,
        CreatedAt DATETIME2(0)      NOT NULL CONSTRAINT DF_Notifications_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_Notifications_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id)
    );
    CREATE INDEX IX_Notifications_UserId_IsRead ON dbo.Notifications(UserId, IsRead, CreatedAt DESC);
END
GO

-- 4. Profile Change Requests Table (Client & Staff edits require Admin/SuperAdmin approval)
IF OBJECT_ID(N'dbo.ProfileChangeRequests', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ProfileChangeRequests (
        Id                  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        RequesterUserId     INT               NOT NULL,
        RequesterRole       NVARCHAR(50)      NOT NULL,
        TargetClientId      INT               NULL,
        CurrentValuesJson   NVARCHAR(MAX)     NOT NULL,
        ProposedValuesJson  NVARCHAR(MAX)     NOT NULL,
        Status              NVARCHAR(30)      NOT NULL CONSTRAINT DF_ProfileChangeRequests_Status DEFAULT N'Pending',
        ReviewerUserId      INT               NULL,
        ReviewNotes         NVARCHAR(500)     NULL,
        CreatedAt           DATETIME2(0)      NOT NULL CONSTRAINT DF_ProfileChangeRequests_CreatedAt DEFAULT SYSUTCDATETIME(),
        ReviewedAt          DATETIME2(0)      NULL,
        CONSTRAINT FK_ProfileChangeRequests_Requester FOREIGN KEY (RequesterUserId) REFERENCES dbo.Users(Id),
        CONSTRAINT FK_ProfileChangeRequests_Reviewer  FOREIGN KEY (ReviewerUserId)  REFERENCES dbo.Users(Id),
        CONSTRAINT FK_ProfileChangeRequests_Client    FOREIGN KEY (TargetClientId)  REFERENCES dbo.Clients(Id)
    );
    CREATE INDEX IX_ProfileChangeRequests_Status ON dbo.ProfileChangeRequests(Status, CreatedAt DESC);
END
GO

-- 5. Seed Initial Notifications for primary accounts (mix of unread and read)
DECLARE @SuperAdminId INT = (SELECT Id FROM dbo.Users WHERE Email = N'superadmin@doublev.ph');
DECLARE @AdminId      INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');
DECLARE @StaffId      INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff1@doublev.ph');
DECLARE @ClientId     INT = (SELECT Id FROM dbo.Users WHERE Email = N'client1@doublev.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.Notifications)
   AND @SuperAdminId IS NOT NULL AND @AdminId IS NOT NULL AND @StaffId IS NOT NULL AND @ClientId IS NOT NULL
BEGIN
    INSERT INTO dbo.Notifications (UserId, Title, Message, Category, IsRead, ReadAt, CreatedAt)
    VALUES
    -- Client 1 notifications
    (@ClientId, N'VAT Return (BIR Form 2550Q) Due Soon', N'Your Q2 2026 VAT Return is due on Jul 25, 2026. Please upload remaining input VAT receipts.', N'Filing', 0, NULL, DATEADD(HOUR, -2, SYSUTCDATETIME())),
    (@ClientId, N'New Document Request from Staff 1', N'Submit Q2 2026 sales and purchases listing (SLSP) for VAT reconciliation.', N'Task', 0, NULL, DATEADD(HOUR, -6, SYSUTCDATETIME())),
    (@ClientId, N'BIR Form 1601EQ Filed Successfully', N'Your Q1 2026 Withholding Tax Return was transmitted via eFPS.', N'Filing', 1, DATEADD(DAY, -1, SYSUTCDATETIME()), DATEADD(DAY, -2, SYSUTCDATETIME())),

    -- Staff 1 notifications
    (@StaffId, N'Client Uploaded New Schedule', N'Client 1 Corp. uploaded supporting schedules for compliance verification.', N'Document', 0, NULL, DATEADD(HOUR, -1, SYSUTCDATETIME())),
    (@StaffId, N'Q2 2026 Filing Queue Updated', N'2 assigned client accounts (Client 1 Corp., Client 2 Corp.) have upcoming Q2 filings.', N'Filing', 0, NULL, DATEADD(HOUR, -5, SYSUTCDATETIME())),

    -- Admin notifications
    (@AdminId, N'BIR Returns Awaiting Approval', N'Multiple client BIR Form 2550Q returns are marked In Review and ready for Admin sign-off.', N'Approval', 0, NULL, DATEADD(MINUTE, -45, SYSUTCDATETIME())),
    (@AdminId, N'Monthly Compliance Digest Ready', N'Firm roster initialized across 40 active corporate clients and 20 compliance officers.', N'System', 1, DATEADD(DAY, -1, SYSUTCDATETIME()), DATEADD(DAY, -2, SYSUTCDATETIME())),

    -- SuperAdmin notifications
    (@SuperAdminId, N'Roster Provisioning Verified', N'1 SuperAdmin, 1 Admin, 20 Staff, and 40 Client accounts are active.', N'Security', 0, NULL, DATEADD(MINUTE, -30, SYSUTCDATETIME())),
    (@SuperAdminId, N'Archive & Recovery Protection Active', N'Soft-delete archiving is enabled across users, clients, filings, tasks, and documents.', N'Archive', 0, NULL, DATEADD(HOUR, -3, SYSUTCDATETIME()));
END
GO

PRINT 'Script 06 (Archive, Notifications & Profile Approvals) applied successfully.';
GO
