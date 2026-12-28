-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 05: Idempotent Seed Data
--   1 SuperAdmin (superadmin@doublev.ph / SuperAdmin@123)
--   1 Admin      (admin@doublev.ph      / Admin@123)
--  20 Staff      (staff1..staff20@doublev.ph   / Staff@123)
--  40 Clients    (client1..client40@doublev.ph / Client@123)
-- =============================================================================

USE [DoubleVTaxComplianceDb];
GO

-- 1. Seed Roles
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Name = N'SuperAdmin')
    INSERT INTO dbo.Roles (Name, Description) VALUES (N'SuperAdmin', N'Full system governance, role management, audit logs, and tax form catalog');

IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Name = N'Admin')
    INSERT INTO dbo.Roles (Name, Description) VALUES (N'Admin', N'Firm operations manager overseeing clients, staff assignments, and filing approvals');

IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Name = N'Staff')
    INSERT INTO dbo.Roles (Name, Description) VALUES (N'Staff', N'Tax compliance officer managing assigned clients, filings, and document reviews');

IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Name = N'Client')
    INSERT INTO dbo.Roles (Name, Description) VALUES (N'Client', N'Taxpayer / client portal account to track compliance, deadlines, and uploads');
GO

-- 2. Seed Tax Form Types (Philippine BIR Forms)
IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'2550Q')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'2550Q', N'VAT Return', N'Quarterly', 25, N'Quarterly Value-Added Tax Return (BIR Form 2550Q)');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'1601EQ')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'1601EQ', N'Withholding Tax Return', N'Quarterly', 30, N'Quarterly Remittance Return of Creditable Income Taxes Withheld (Expanded) — due on or before the last day of the month following quarter close');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'1601E')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'1601E', N'EWT Remittance', N'Monthly', 10, N'Legacy Monthly EWT Return (superseded by BIR Forms 0619-E and 1601-EQ under TRAIN Law)');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'1601C')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'1601C', N'Compensation Withholding Tax', N'Monthly', 10, N'Monthly Remittance Return of Income Taxes Withheld on Compensation');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'1702Q')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'1702Q', N'Quarterly Income Tax Return', N'Quarterly', 29, N'Quarterly Income Tax Return for Corporations and Partnerships');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'0619E')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'0619E', N'Monthly Remittance Form (EWT)', N'Monthly', 10, N'Monthly Remittance Form of Creditable Income Taxes Withheld (Expanded)');
GO

-- 3. Seed Accounts: 1 SuperAdmin, 1 Admin, 20 Staff (staff1..20), 40 Clients (client1..40)
DECLARE @SuperAdminRoleId INT = (SELECT Id FROM dbo.Roles WHERE Name = N'SuperAdmin');
DECLARE @AdminRoleId      INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Admin');
DECLARE @StaffRoleId      INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Staff');
DECLARE @ClientRoleId     INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Client');

DECLARE @SuperAdminHash NVARCHAR(255) = N'v1.100000.8NPzicx4hVXydctz4kDGMA==.rFBvuLIMZNGskdXMODoyfdVe9rDL9au3MmqgL+MXXTY=';
DECLARE @AdminHash      NVARCHAR(255) = N'v1.100000.ScBJIZUxAbrkob3+XFexRg==.hCJl4KFBp+mPXKtQ5sEMw9/OpMubuLdgr2H5ZbB+QCo=';
DECLARE @StaffHash      NVARCHAR(255) = N'v1.100000.DyDVgNOyizLHHyJHQ8h/8g==.pwdaL1u/5nyMlZYx6Ruec+HbRjQC1zfFy3XMORmpQbY=';
DECLARE @ClientHash     NVARCHAR(255) = N'v1.100000.n8MTyWvCKueNmZZQG4couw==.duYiNnpg2QaKXORUS2MCA2iYEZweVPT10mYBZw8S94Y=';

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'superadmin@doublev.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@SuperAdminRoleId, N'superadmin@doublev.ph', @SuperAdminHash,
            N'SuperAdmin', N'+63 917 555 0001', N'Executive & Governance', N'SA');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'admin@doublev.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@AdminRoleId, N'admin@doublev.ph', @AdminHash,
            N'Admin', N'+63 917 555 0002', N'Tax Advisory Operations', N'AD');

-- 20 Staff accounts: staff1@doublev.ph .. staff20@doublev.ph
DECLARE @s INT = 1;
WHILE @s <= 20
BEGIN
    DECLARE @sEmail NVARCHAR(150) = CONCAT(N'staff', @s, N'@doublev.ph');
    IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = @sEmail)
    BEGIN
        INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
        VALUES (
            @StaffRoleId,
            @sEmail,
            @StaffHash,
            CONCAT(N'Staff ', @s),
            CONCAT(N'+63 917 555 ', RIGHT(CONCAT(N'0100', @s), 4)),
            CASE WHEN @s <= 10 THEN N'BIR Compliance Team A' ELSE N'BIR Compliance Team B' END,
            CONCAT(N'S', @s)
        );
    END
    SET @s += 1;
END

-- 40 Client accounts & profiles: client1@doublev.ph .. client40@doublev.ph
DECLARE @AdminId INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');
DECLARE @c INT = 1;
WHILE @c <= 40
BEGIN
    DECLARE @cEmail NVARCHAR(150) = CONCAT(N'client', @c, N'@doublev.ph');
    IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = @cEmail)
    BEGIN
        INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
        VALUES (
            @ClientRoleId,
            @cEmail,
            @ClientHash,
            CONCAT(N'Client ', @c),
            CONCAT(N'+63 917 555 ', RIGHT(CONCAT(N'0200', @c), 4)),
            N'Finance & Accounting',
            CONCAT(N'C', @c)
        );
    END

    DECLARE @cUserId INT = (SELECT Id FROM dbo.Users WHERE Email = @cEmail);
    DECLARE @assignedStaffNum INT = ((@c - 1) / 2) + 1; -- 2 clients per staff (staff1..staff20)
    DECLARE @assignedStaffId INT = (SELECT Id FROM dbo.Users WHERE Email = CONCAT(N'staff', @assignedStaffNum, N'@doublev.ph'));

    DECLARE @tin NVARCHAR(50) = CONCAT(N'001-', RIGHT(CONCAT(N'000', @c), 3), N'-000-000');
    DECLARE @rdo NVARCHAR(50) = CASE (@c % 5)
        WHEN 1 THEN N'044 - Taguig-Pateros'
        WHEN 2 THEN N'047 - East Makati'
        WHEN 3 THEN N'043 - Pasig'
        WHEN 4 THEN N'039 - South Quezon City'
        ELSE N'050 - South Makati'
    END;
    DECLARE @industry NVARCHAR(100) = CASE (@c % 5)
        WHEN 1 THEN N'Industrial Manufacturing'
        WHEN 2 THEN N'Logistics & Supply Chain'
        WHEN 3 THEN N'Retail & Distribution'
        WHEN 4 THEN N'Food & Beverage'
        ELSE N'Professional Services'
    END;
    DECLARE @taxClass NVARCHAR(50) = CASE (@c % 3)
        WHEN 0 THEN N'Non-VAT'
        WHEN 2 THEN N'Large Taxpayer'
        ELSE N'VAT Registered'
    END;
    DECLARE @clientStatus NVARCHAR(30) = CASE WHEN @c % 8 = 0 THEN N'At Risk' ELSE N'Active' END;
    DECLARE @rate DECIMAL(5,2) = CASE WHEN @c % 8 = 0 THEN 75.00 ELSE 100.00 END;

    IF NOT EXISTS (SELECT 1 FROM dbo.Clients WHERE UserId = @cUserId)
    BEGIN
        INSERT INTO dbo.Clients (
            UserId, CompanyName, TinNumber, RdoCode, Industry, BusinessAddress,
            ContactPerson, ContactEmail, ContactPhone, TaxClassification,
            AssignedStaffId, AssignedAdminId, ComplianceRate, Status
        )
        VALUES (
            @cUserId,
            CONCAT(N'Client ', @c, N' Corp.'),
            @tin,
            @rdo,
            @industry,
            CONCAT(N'Unit ', @c, N'01 Corporate Center, Metro Manila'),
            CONCAT(N'Client ', @c),
            @cEmail,
            CONCAT(N'+63 917 555 ', RIGHT(CONCAT(N'0200', @c), 4)),
            @taxClass,
            @assignedStaffId,
            @AdminId,
            @rate,
            @clientStatus
        );
    END

    SET @c += 1;
END
GO

-- 4. Seed 12-Month Compliance Timelines (FY 2026) for all 40 clients
DECLARE @Months TABLE (MonthNumber INT, MonthLabel NVARCHAR(15), DefaultStatus NVARCHAR(30), DefaultDue NVARCHAR(40));
INSERT INTO @Months (MonthNumber, MonthLabel, DefaultStatus, DefaultDue)
VALUES
    (1,  N'Jan', N'Filed',    N'Filed'),
    (2,  N'Feb', N'Filed',    N'Filed'),
    (3,  N'Mar', N'Filed',    N'Filed'),
    (4,  N'Apr', N'Filed',    N'Filed'),
    (5,  N'May', N'Filed',    N'Filed'),
    (6,  N'Jun', N'Filed',    N'Filed'),
    (7,  N'Jul', N'Due',      N'Due Jul 25'),
    (8,  N'Aug', N'Upcoming', N'Due Aug 25'),
    (9,  N'Sep', N'Upcoming', N'Due Sep 25'),
    (10, N'Oct', N'Upcoming', N'Due Oct 25'),
    (11, N'Nov', N'Upcoming', N'Due Nov 25'),
    (12, N'Dec', N'Upcoming', N'Due Dec 25');

INSERT INTO dbo.ComplianceTimelines (ClientId, FiscalYear, MonthNumber, MonthLabel, Status, DueLabel)
SELECT
    c.Id,
    2026,
    m.MonthNumber,
    m.MonthLabel,
    CASE WHEN c.Status = N'At Risk' AND m.MonthNumber = 6 THEN N'Action Required' ELSE m.DefaultStatus END,
    CASE WHEN c.Status = N'At Risk' AND m.MonthNumber = 6 THEN N'Revision' ELSE m.DefaultDue END
FROM dbo.Clients c
CROSS JOIN @Months m
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.ComplianceTimelines ct
    WHERE ct.ClientId = c.Id AND ct.FiscalYear = 2026 AND ct.MonthNumber = m.MonthNumber
);
GO

-- 5. Seed Representative BIR Filings, Tasks & Documents across the 40 clients
DECLARE @F2550Q  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'2550Q');
DECLARE @F1601EQ INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1601EQ');
DECLARE @F1601C  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1601C');
DECLARE @F1702Q  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1702Q');
DECLARE @AdminId2 INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFilings)
BEGIN
    -- Q1 2550Q Filed for all 40 clients
    INSERT INTO dbo.TaxFilings (ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate, SubmittedAt, Status, ReferenceNumber, TaxDueAmount, PreparedByUserId, ApprovedByUserId, Remarks)
    SELECT
        c.Id, @F2550Q, 2026, N'Q1 2026', '2026-04-25', '2026-04-20T10:00:00',
        N'Filed', CONCAT(N'EFPS-2026-Q1-2550Q-', RIGHT(CONCAT(N'000', c.Id), 3)),
        150000.00 + (c.Id * 5000.00), c.AssignedStaffId, @AdminId2, N'Q1 VAT return reconciled and transmitted via eFPS.'
    FROM dbo.Clients c;

    -- Q1 1601EQ Filed for all 40 clients
    INSERT INTO dbo.TaxFilings (ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate, SubmittedAt, Status, ReferenceNumber, TaxDueAmount, PreparedByUserId, ApprovedByUserId, Remarks)
    SELECT
        c.Id, @F1601EQ, 2026, N'Q1 2026', '2026-04-30', '2026-04-24T11:15:00',
        N'Filed', CONCAT(N'EFPS-2026-Q1-1601EQ-', RIGHT(CONCAT(N'000', c.Id), 3)),
        48000.00 + (c.Id * 1200.00), c.AssignedStaffId, @AdminId2, N'Q1 EWT return and QAP alphalist confirmed.'
    FROM dbo.Clients c;

    -- Q2 2550Q Upcoming / In Review / Action Required mix across all 40 clients
    INSERT INTO dbo.TaxFilings (ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate, SubmittedAt, Status, ReferenceNumber, TaxDueAmount, PreparedByUserId, ApprovedByUserId, Remarks)
    SELECT
        c.Id, @F2550Q, 2026, N'Q2 2026', '2026-07-25', NULL,
        CASE
            WHEN c.Status = N'At Risk' THEN N'Action Required'
            WHEN c.Id % 3 = 0 THEN N'In Review'
            ELSE N'Upcoming'
        END,
        NULL,
        165000.00 + (c.Id * 4500.00), c.AssignedStaffId, NULL,
        CASE
            WHEN c.Status = N'At Risk' THEN N'Pending input VAT invoices and SLSP reconciliation.'
            WHEN c.Id % 3 = 0 THEN N'Prepared by compliance officer; awaiting Admin approval.'
            ELSE N'Scheduled for Q2 VAT filing.'
        END
    FROM dbo.Clients c;

    -- Q2 1702Q Scheduled for first 10 clients
    INSERT INTO dbo.TaxFilings (ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate, SubmittedAt, Status, ReferenceNumber, TaxDueAmount, PreparedByUserId, ApprovedByUserId, Remarks)
    SELECT TOP (10)
        c.Id, @F1702Q, 2026, N'Q2 2026', '2026-08-29', NULL,
        N'Scheduled', NULL,
        240000.00 + (c.Id * 8000.00), c.AssignedStaffId, NULL, N'Quarterly corporate income tax return scheduled.'
    FROM dbo.Clients c
    ORDER BY c.Id;

    -- Recalculate each client's compliance rate accurately from seeded filings
    UPDATE c
    SET ComplianceRate = CAST(ROUND(
        (CAST((SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id AND tf.Status = N'Filed') AS DECIMAL(10,2)) /
         NULLIF((SELECT COUNT(1) FROM dbo.TaxFilings tf WHERE tf.ClientId = c.Id), 0)) * 100.0, 1) AS DECIMAL(5,2))
    FROM dbo.Clients c;
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.ComplianceTasks)
BEGIN
    INSERT INTO dbo.ComplianceTasks (ClientId, Title, Description, Category, Priority, Status, DueDate, AssignedToUserId, CreatedByUserId, IsCompleted)
    SELECT
        c.Id,
        CONCAT(N'Submit Q2 2026 sales and purchases listing (', c.CompanyName, N')'),
        N'Upload Summary List of Sales and Purchases (SLSP) for Q2 VAT filing review.',
        N'Document Request',
        CASE WHEN c.Status = N'At Risk' THEN N'High' ELSE N'Medium' END,
        CASE WHEN c.Status = N'At Risk' THEN N'Action Required' ELSE N'Open' END,
        '2026-07-20',
        c.UserId,
        c.AssignedStaffId,
        0
    FROM dbo.Clients c
    WHERE c.Id <= 10;
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.ClientDocuments)
BEGIN
    INSERT INTO dbo.ClientDocuments (ClientId, FileName, StoredPath, Category, FileSizeBytes, MimeType, Status, UploadedByUserId)
    SELECT
        c.Id,
        CONCAT(N'Client', c.Id, N'_Q1_2026_BIR_2550Q_Confirmation.pdf'),
        CONCAT(N'/uploads/client', c.Id, N'_q1_2550q.pdf'),
        N'BIR Receipt',
        245760,
        N'application/pdf',
        CASE WHEN c.Id % 2 = 0 THEN N'Submitted' ELSE N'Verified' END,
        c.UserId
    FROM dbo.Clients c
    WHERE c.Id <= 10;
END
GO

-- 6. Seed Initial Audit Log
DECLARE @SuperAdminUser INT = (SELECT Id FROM dbo.Users WHERE Email = N'superadmin@doublev.ph');
IF NOT EXISTS (SELECT 1 FROM dbo.AuditLogs)
BEGIN
    INSERT INTO dbo.AuditLogs (UserId, UserEmail, UserRole, Action, EntityName, EntityId, Details, IpAddress)
    VALUES
    (@SuperAdminUser, N'superadmin@doublev.ph', N'SuperAdmin', N'SystemSeed', N'Users', N'62',
     N'Initialized roster: 1 SuperAdmin, 1 Admin, 20 Staff (staff1..staff20), and 40 Clients (client1..client40).', N'127.0.0.1');
END
GO

PRINT 'Seed data applied successfully (1 SuperAdmin, 1 Admin, 20 Staff, 40 Clients).';
GO
