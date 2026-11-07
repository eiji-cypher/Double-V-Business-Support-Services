-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 05: Idempotent Seed Data (Roles, 4 Demo Users, Clients, BIR Filings)
-- =============================================================================
-- Demo Login Accounts:
--   SuperAdmin : superadmin@doublev.ph  / SuperAdmin@123
--   Admin      : admin@doublev.ph       / Admin@123
--   Staff      : staff@doublev.ph       / Staff@123
--   Client     : client@acme.ph         / Client@123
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

DECLARE @SuperAdminRoleId INT = (SELECT Id FROM dbo.Roles WHERE Name = N'SuperAdmin');
DECLARE @AdminRoleId      INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Admin');
DECLARE @StaffRoleId      INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Staff');
DECLARE @ClientRoleId     INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Client');

-- 2. Seed Users (PBKDF2-SHA256 hashes matching DoubleV.Api.Common.Security.PasswordHasher)
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'superadmin@doublev.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@SuperAdminRoleId, N'superadmin@doublev.ph',
            N'v1.100000.8NPzicx4hVXydctz4kDGMA==.rFBvuLIMZNGskdXMODoyfdVe9rDL9au3MmqgL+MXXTY=',
            N'Victoria Velasquez', N'+63 917 555 0101', N'Executive & Governance', N'VV');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'admin@doublev.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@AdminRoleId, N'admin@doublev.ph',
            N'v1.100000.ScBJIZUxAbrkob3+XFexRg==.hCJl4KFBp+mPXKtQ5sEMw9/OpMubuLdgr2H5ZbB+QCo=',
            N'Marco Villanueva', N'+63 917 555 0102', N'Tax Advisory Operations', N'MV');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'staff@doublev.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@StaffRoleId, N'staff@doublev.ph',
            N'v1.100000.DyDVgNOyizLHHyJHQ8h/8g==.pwdaL1u/5nyMlZYx6Ruec+HbRjQC1zfFy3XMORmpQbY=',
            N'Clarisse Mendoza', N'+63 917 555 0103', N'BIR Compliance Team A', N'CM');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'staff2@doublev.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@StaffRoleId, N'staff2@doublev.ph',
            N'v1.100000.DyDVgNOyizLHHyJHQ8h/8g==.pwdaL1u/5nyMlZYx6Ruec+HbRjQC1zfFy3XMORmpQbY=',
            N'Rafael Soriano', N'+63 917 555 0104', N'BIR Compliance Team B', N'RS');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'client@acme.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@ClientRoleId, N'client@acme.ph',
            N'v1.100000.n8MTyWvCKueNmZZQG4couw==.duYiNnpg2QaKXORUS2MCA2iYEZweVPT10mYBZw8S94Y=',
            N'Elena Navarro', N'+63 917 555 0201', N'Finance & Treasury', N'DV');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'client@pacificlogistics.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@ClientRoleId, N'client@pacificlogistics.ph',
            N'v1.100000.n8MTyWvCKueNmZZQG4couw==.duYiNnpg2QaKXORUS2MCA2iYEZweVPT10mYBZw8S94Y=',
            N'Gabriel Bautista', N'+63 917 555 0202', N'Accounting', N'PL');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'client@solarisretail.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@ClientRoleId, N'client@solarisretail.ph',
            N'v1.100000.n8MTyWvCKueNmZZQG4couw==.duYiNnpg2QaKXORUS2MCA2iYEZweVPT10mYBZw8S94Y=',
            N'Patricia Lim', N'+63 917 555 0203', N'Controller Office', N'SR');

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'client@harborfoods.ph')
    INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, Department, AvatarInitials)
    VALUES (@ClientRoleId, N'client@harborfoods.ph',
            N'v1.100000.n8MTyWvCKueNmZZQG4couw==.duYiNnpg2QaKXORUS2MCA2iYEZweVPT10mYBZw8S94Y=',
            N'Dennis Tan', N'+63 917 555 0204', N'Finance', N'HF');
GO

-- 3. Seed Tax Form Types (Philippine BIR Forms)
IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'2550Q')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'2550Q', N'VAT Return', N'Quarterly', 25, N'Quarterly Value-Added Tax Return (BIR Form 2550Q)');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'1601EQ')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'1601EQ', N'Withholding Tax Return', N'Quarterly', 25, N'Quarterly Remittance Return of Creditable Income Taxes Withheld (Expanded)');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFormTypes WHERE FormCode = N'1601E')
    INSERT INTO dbo.TaxFormTypes (FormCode, FormName, Frequency, DefaultDueDay, Description)
    VALUES (N'1601E', N'EWT Remittance', N'Monthly', 10, N'Monthly Remittance Return of Creditable Income Taxes Withheld (Expanded)');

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

-- 4. Seed Clients
DECLARE @AdminId   INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');
DECLARE @Staff1Id  INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff@doublev.ph');
DECLARE @Staff2Id  INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff2@doublev.ph');
DECLARE @AcmeUser  INT = (SELECT Id FROM dbo.Users WHERE Email = N'client@acme.ph');
DECLARE @PacUser   INT = (SELECT Id FROM dbo.Users WHERE Email = N'client@pacificlogistics.ph');
DECLARE @SolUser   INT = (SELECT Id FROM dbo.Users WHERE Email = N'client@solarisretail.ph');
DECLARE @HarUser   INT = (SELECT Id FROM dbo.Users WHERE Email = N'client@harborfoods.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.Clients WHERE TinNumber = N'008-452-190-000')
    INSERT INTO dbo.Clients (UserId, CompanyName, TinNumber, RdoCode, Industry, BusinessAddress, ContactPerson, ContactEmail, ContactPhone, TaxClassification, AssignedStaffId, AssignedAdminId, ComplianceRate, Status)
    VALUES (@AcmeUser, N'Acme Manufacturing Corp.', N'008-452-190-000', N'044 - Taguig-Pateros', N'Industrial Manufacturing', N'18F High Street South Corporate Plaza, BGC, Taguig City', N'Elena Navarro', N'client@acme.ph', N'+63 917 555 0201', N'VAT Registered', @Staff1Id, @AdminId, 92.00, N'Active');

IF NOT EXISTS (SELECT 1 FROM dbo.Clients WHERE TinNumber = N'009-718-334-000')
    INSERT INTO dbo.Clients (UserId, CompanyName, TinNumber, RdoCode, Industry, BusinessAddress, ContactPerson, ContactEmail, ContactPhone, TaxClassification, AssignedStaffId, AssignedAdminId, ComplianceRate, Status)
    VALUES (@PacUser, N'Pacific Freight & Logistics Inc.', N'009-718-334-000', N'047 - East Makati', N'Logistics & Supply Chain', N'12F Ayala Triangle Tower 2, Makati City', N'Gabriel Bautista', N'client@pacificlogistics.ph', N'+63 917 555 0202', N'Large Taxpayer', @Staff1Id, @AdminId, 96.50, N'Active');

IF NOT EXISTS (SELECT 1 FROM dbo.Clients WHERE TinNumber = N'010-284-512-000')
    INSERT INTO dbo.Clients (UserId, CompanyName, TinNumber, RdoCode, Industry, BusinessAddress, ContactPerson, ContactEmail, ContactPhone, TaxClassification, AssignedStaffId, AssignedAdminId, ComplianceRate, Status)
    VALUES (@SolUser, N'Solaris Retail Holdings Corp.', N'010-284-512-000', N'043 - Pasig', N'Retail & Distribution', N'Unit 2404 Ortigas Center Corporate Tower, Pasig City', N'Patricia Lim', N'client@solarisretail.ph', N'+63 917 555 0203', N'VAT Registered', @Staff2Id, @AdminId, 78.00, N'At Risk');

IF NOT EXISTS (SELECT 1 FROM dbo.Clients WHERE TinNumber = N'011-903-441-000')
    INSERT INTO dbo.Clients (UserId, CompanyName, TinNumber, RdoCode, Industry, BusinessAddress, ContactPerson, ContactEmail, ContactPhone, TaxClassification, AssignedStaffId, AssignedAdminId, ComplianceRate, Status)
    VALUES (@HarUser, N'Harbor Fresh Foods Ventures', N'011-903-441-000', N'039 - South Quezon City', N'Food & Beverage', N'88 Timog Avenue, Quezon City', N'Dennis Tan', N'client@harborfoods.ph', N'+63 917 555 0204', N'Non-VAT', @Staff2Id, @AdminId, 88.50, N'Active');
GO

-- 5. Seed Compliance Timelines for Acme Manufacturing Corp. (FY 2026) matching UI mockup
DECLARE @AcmeId  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'008-452-190-000');
DECLARE @PacId   INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'009-718-334-000');
DECLARE @SolId   INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'010-284-512-000');

IF NOT EXISTS (SELECT 1 FROM dbo.ComplianceTimelines WHERE ClientId = @AcmeId AND FiscalYear = 2026)
BEGIN
    INSERT INTO dbo.ComplianceTimelines (ClientId, FiscalYear, MonthNumber, MonthLabel, Status, DueLabel) VALUES
    (@AcmeId, 2026, 1, N'Jan', N'Filed',    N'Filed'),
    (@AcmeId, 2026, 2, N'Feb', N'Filed',    N'Filed'),
    (@AcmeId, 2026, 3, N'Mar', N'Filed',    N'Filed'),
    (@AcmeId, 2026, 4, N'Apr', N'Filed',    N'Filed'),
    (@AcmeId, 2026, 5, N'May', N'Filed',    N'Filed'),
    (@AcmeId, 2026, 6, N'Jun', N'Filed',    N'Filed'),
    (@AcmeId, 2026, 7, N'Jul', N'Due',      N'Due Jul 25'),
    (@AcmeId, 2026, 8, N'Aug', N'Upcoming', N'Due Aug 25'),
    (@AcmeId, 2026, 9, N'Sep', N'Upcoming', N'Due Sep 25');
END

IF NOT EXISTS (SELECT 1 FROM dbo.ComplianceTimelines WHERE ClientId = @PacId AND FiscalYear = 2026)
BEGIN
    INSERT INTO dbo.ComplianceTimelines (ClientId, FiscalYear, MonthNumber, MonthLabel, Status, DueLabel) VALUES
    (@PacId, 2026, 1, N'Jan', N'Filed', N'Filed'),
    (@PacId, 2026, 2, N'Feb', N'Filed', N'Filed'),
    (@PacId, 2026, 3, N'Mar', N'Filed', N'Filed'),
    (@PacId, 2026, 4, N'Apr', N'Filed', N'Filed'),
    (@PacId, 2026, 5, N'May', N'Filed', N'Filed'),
    (@PacId, 2026, 6, N'Jun', N'Filed', N'Filed'),
    (@PacId, 2026, 7, N'Jul', N'Due',   N'Due Jul 25'),
    (@PacId, 2026, 8, N'Aug', N'Upcoming', N'Due Aug 25'),
    (@PacId, 2026, 9, N'Sep', N'Upcoming', N'Due Sep 25');
END

IF NOT EXISTS (SELECT 1 FROM dbo.ComplianceTimelines WHERE ClientId = @SolId AND FiscalYear = 2026)
BEGIN
    INSERT INTO dbo.ComplianceTimelines (ClientId, FiscalYear, MonthNumber, MonthLabel, Status, DueLabel) VALUES
    (@SolId, 2026, 1, N'Jan', N'Filed',           N'Filed'),
    (@SolId, 2026, 2, N'Feb', N'Filed',           N'Filed'),
    (@SolId, 2026, 3, N'Mar', N'Filed',           N'Filed'),
    (@SolId, 2026, 4, N'Apr', N'Filed',           N'Filed'),
    (@SolId, 2026, 5, N'May', N'Action Required', N'Revision'),
    (@SolId, 2026, 6, N'Jun', N'Action Required', N'Overdue'),
    (@SolId, 2026, 7, N'Jul', N'Due',             N'Due Jul 25'),
    (@SolId, 2026, 8, N'Aug', N'Upcoming',        N'Due Aug 25'),
    (@SolId, 2026, 9, N'Sep', N'Upcoming',        N'Due Sep 25');
END
GO

-- 6. Seed Tax Filings (Matches UI Mockup counts for Acme: 12 Filed YTD, 2 Upcoming, 1 Action Required, plus 1 Scheduled)
DECLARE @AcmeClientId INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'008-452-190-000');
DECLARE @PacClientId  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'009-718-334-000');
DECLARE @SolClientId  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'010-284-512-000');
DECLARE @HarClientId  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'011-903-441-000');

DECLARE @F2550Q  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'2550Q');
DECLARE @F1601EQ INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1601EQ');
DECLARE @F1601E  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1601E');
DECLARE @F1601C  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1601C');
DECLARE @F1702Q  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'1702Q');
DECLARE @F0619E  INT = (SELECT Id FROM dbo.TaxFormTypes WHERE FormCode = N'0619E');

DECLARE @Staff1  INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff@doublev.ph');
DECLARE @Staff2  INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff2@doublev.ph');
DECLARE @Admin1  INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.TaxFilings WHERE ClientId = @AcmeClientId)
BEGIN
    INSERT INTO dbo.TaxFilings (ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate, SubmittedAt, Status, ReferenceNumber, TaxDueAmount, PreparedByUserId, ApprovedByUserId, Remarks)
    VALUES
    -- 12 Filed YTD Returns for Acme (latest 3 match screenshot table)
    (@AcmeClientId, @F2550Q,  2026, N'Jun 2026', '2026-07-25', '2026-07-10T09:15:00', N'Filed', N'EFPS-2026-0710-2550Q',  428500.00, @Staff1, @Admin1, N'Q2 VAT return reconciled and transmitted via eFPS.'),
    (@AcmeClientId, @F1601EQ, 2026, N'Jun 2026', '2026-07-25', '2026-07-10T09:20:00', N'Filed', N'EFPS-2026-0710-1601EQ', 142300.00, @Staff1, @Admin1, N'Q2 QAP alphalist validated.'),
    (@AcmeClientId, @F1601E,  2026, N'Jun 2026', '2026-07-10', '2026-07-10T09:25:00', N'Filed', N'EFPS-2026-0710-1601E',   48900.00, @Staff1, @Admin1, N'Monthly expanded withholding tax settled.'),
    (@AcmeClientId, @F1601C,  2026, N'May 2026', '2026-06-10', '2026-06-08T14:00:00', N'Filed', N'EFPS-2026-0608-1601C',   95400.00, @Staff1, @Admin1, N'May payroll withholding filed on time.'),
    (@AcmeClientId, @F0619E,  2026, N'May 2026', '2026-06-10', '2026-06-08T14:10:00', N'Filed', N'EFPS-2026-0608-0619E',   41200.00, @Staff1, @Admin1, N'May EWT remittance confirmed.'),
    (@AcmeClientId, @F1601C,  2026, N'Apr 2026', '2026-05-10', '2026-05-07T11:30:00', N'Filed', N'EFPS-2026-0507-1601C',   94100.00, @Staff1, @Admin1, N'April compensation tax remitted.'),
    (@AcmeClientId, @F0619E,  2026, N'Apr 2026', '2026-05-10', '2026-05-07T11:45:00', N'Filed', N'EFPS-2026-0507-0619E',   39850.00, @Staff1, @Admin1, N'April EWT filed.'),
    (@AcmeClientId, @F1702Q,  2026, N'Q1 2026',  '2026-05-29', '2026-05-22T16:10:00', N'Filed', N'EFPS-2026-0522-1702Q',  612000.00, @Staff1, @Admin1, N'Q1 Corporate income tax return filed.'),
    (@AcmeClientId, @F2550Q,  2026, N'Q1 2026',  '2026-04-25', '2026-04-20T10:00:00', N'Filed', N'EFPS-2026-0420-2550Q',  389200.00, @Staff1, @Admin1, N'Q1 VAT filed.'),
    (@AcmeClientId, @F1601EQ, 2026, N'Q1 2026',  '2026-04-25', '2026-04-20T10:15:00', N'Filed', N'EFPS-2026-0420-1601EQ', 128400.00, @Staff1, @Admin1, N'Q1 EWT quarterly return filed.'),
    (@AcmeClientId, @F1601C,  2026, N'Feb 2026', '2026-03-10', '2026-03-09T13:20:00', N'Filed', N'EFPS-2026-0309-1601C',   92800.00, @Staff1, @Admin1, N'Feb payroll withholding filed.'),
    (@AcmeClientId, @F1601C,  2026, N'Jan 2026', '2026-02-10', '2026-02-08T15:40:00', N'Filed', N'EFPS-2026-0208-1601C',   91500.00, @Staff1, @Admin1, N'Jan payroll withholding filed.'),
    -- 2 Upcoming + 1 Scheduled (Matches Upcoming Deadlines panel)
    (@AcmeClientId, @F2550Q,  2026, N'Q2 2026',  '2026-07-25', NULL, N'Upcoming',  NULL, 452100.00, @Staff1, NULL, N'Pending final VAT input tax invoices from client.'),
    (@AcmeClientId, @F1601EQ, 2026, N'Q2 2026',  '2026-07-25', NULL, N'Upcoming',  NULL, 151750.00, @Staff1, NULL, N'QAP alphalist ready for review.'),
    (@AcmeClientId, @F1601E,  2026, N'Jul 2026', '2026-08-10', NULL, N'Scheduled', NULL,  49500.00, @Staff1, NULL, N'Scheduled for August remittance window.'),
    -- 1 Action Required
    (@AcmeClientId, @F1702Q,  2026, N'Q2 2026',  '2026-08-29', NULL, N'Action Required', NULL, 635000.00, @Staff1, NULL, N'Missing signed trial balance & Q2 sales listing.');

    -- Other Clients Filings for Staff/Admin/SuperAdmin visibility
    INSERT INTO dbo.TaxFilings (ClientId, TaxFormTypeId, FiscalYear, PeriodLabel, DueDate, SubmittedAt, Status, ReferenceNumber, TaxDueAmount, PreparedByUserId, ApprovedByUserId, Remarks)
    VALUES
    (@PacClientId, @F2550Q,  2026, N'Q2 2026', '2026-07-25', NULL, N'In Review', NULL, 812400.00, @Staff1, NULL, N'Ready for Admin sign-off.'),
    (@PacClientId, @F1601EQ, 2026, N'Jun 2026','2026-07-25', '2026-07-12T10:10:00', N'Filed', N'EFPS-2026-0712-9102', 214000.00, @Staff1, @Admin1, N'Filed ahead of deadline.'),
    (@SolClientId, @F2550Q,  2026, N'Q2 2026', '2026-07-25', NULL, N'Action Required', NULL, 319000.00, @Staff2, NULL, N'Discrepancy between POS Z-readings and VAT summary.'),
    (@SolClientId, @F1601C,  2026, N'Jun 2026','2026-07-10', NULL, N'Overdue', NULL, 118500.00, @Staff2, NULL, N'Awaiting corrected payroll register from client HR.'),
    (@HarClientId, @F1601E,  2026, N'Jul 2026','2026-08-10', NULL, N'Upcoming', NULL, 34200.00, @Staff2, NULL, N'Supplier 2307 certificates collected.');
END
GO

-- 7. Seed Compliance Tasks & Requests (Matches Acme's 3 Open Requests in UI Mockup)
DECLARE @AcmeClientId2 INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'008-452-190-000');
DECLARE @PacClientId2  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'009-718-334-000');
DECLARE @SolClientId2  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'010-284-512-000');
DECLARE @AcmeUserId    INT = (SELECT Id FROM dbo.Users WHERE Email = N'client@acme.ph');
DECLARE @Staff1Id2     INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff@doublev.ph');
DECLARE @Staff2Id2     INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff2@doublev.ph');
DECLARE @AdminId2      INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.ComplianceTasks WHERE ClientId = @AcmeClientId2)
BEGIN
    INSERT INTO dbo.ComplianceTasks (ClientId, Title, Description, Category, Priority, Status, DueDate, AssignedToUserId, CreatedByUserId, IsCompleted)
    VALUES
    (@AcmeClientId2, N'Submit June sales and purchases listing', N'Upload Excel/CSV Summary List of Sales and Purchases (SLSP) for Q2 VAT filing.', N'Document Request', N'High',   N'Action Required', '2026-07-18', @AcmeUserId, @Staff1Id2, 0),
    (@AcmeClientId2, N'Provide supporting documents for VAT reconciliation', N'Attach scanned input VAT official receipts above PHP 50,000.', N'Reconciliation',   N'Medium', N'Open',            '2026-07-21', @AcmeUserId, @Staff1Id2, 0),
    (@AcmeClientId2, N'Confirm Q2 tax workings', N'Review and digitally sign off on draft BIR Form 2550Q & 1601EQ computations.', N'Approval',         N'Medium', N'Open',            '2026-07-23', @AcmeUserId, @AdminId2,  0),
    (@PacClientId2,  N'Approve Pacific Freight Q2 VAT Draft', N'Final manager review prior to eFPS transmission.', N'Approval', N'High', N'In Progress', '2026-07-22', @AdminId2, @Staff1Id2, 0),
    (@SolClientId2,  N'Resolve Solaris POS VAT Variance', N'Reconcile PHP 42,500 output tax difference across Branch 03 POS reports.', N'Reconciliation', N'High', N'Action Required', '2026-07-19', @Staff2Id2, @AdminId2, 0);
END
GO

-- 8. Seed Sample Documents
DECLARE @AcmeClientId3 INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'008-452-190-000');
DECLARE @PacClientId3  INT = (SELECT Id FROM dbo.Clients WHERE TinNumber = N'009-718-334-000');
DECLARE @AcmeUser3     INT = (SELECT Id FROM dbo.Users WHERE Email = N'client@acme.ph');
DECLARE @Staff1Id3     INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff@doublev.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.ClientDocuments WHERE ClientId = @AcmeClientId3)
BEGIN
    INSERT INTO dbo.ClientDocuments (ClientId, FileName, StoredPath, Category, FileSizeBytes, MimeType, Status, UploadedByUserId)
    VALUES
    (@AcmeClientId3, N'Acme_BIR_2550Q_Jun2026_eFPS_Confirmation.pdf', N'/uploads/acme_2550q_jun2026.pdf', N'BIR Receipt',         284512, N'application/pdf', N'Verified',  @Staff1Id3),
    (@AcmeClientId3, N'Acme_Q2_2026_Withholding_Alphalist.xlsx',      N'/uploads/acme_q2_alphalist.xlsx', N'Withholding Alphalist', 142800, N'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', N'Verified', @AcmeUser3),
    (@AcmeClientId3, N'Acme_May2026_Sales_Purchases_Summary.xlsx',    N'/uploads/acme_may_slsp.xlsx',     N'Sales & Purchases',   315904, N'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', N'Submitted', @AcmeUser3),
    (@PacClientId3,  N'PacificFreight_Q2_VAT_Workpapers.pdf',         N'/uploads/pacific_q2_vat.pdf',     N'VAT Reconciliation',  498210, N'application/pdf', N'Submitted', @Staff1Id3);
END
GO

-- 9. Seed Initial Audit Logs
DECLARE @SuperAdminUser INT = (SELECT Id FROM dbo.Users WHERE Email = N'superadmin@doublev.ph');
DECLARE @AdminUser      INT = (SELECT Id FROM dbo.Users WHERE Email = N'admin@doublev.ph');
DECLARE @StaffUser      INT = (SELECT Id FROM dbo.Users WHERE Email = N'staff@doublev.ph');

IF NOT EXISTS (SELECT 1 FROM dbo.AuditLogs)
BEGIN
    INSERT INTO dbo.AuditLogs (UserId, UserEmail, UserRole, Action, EntityName, EntityId, Details, IpAddress)
    VALUES
    (@SuperAdminUser, N'superadmin@doublev.ph', N'SuperAdmin', N'SystemSeed',    N'TaxFormTypes', N'ALL', N'Initialized BIR 2026 tax form templates and filing schedules.', N'127.0.0.1'),
    (@AdminUser,      N'admin@doublev.ph',      N'Admin',      N'ApproveFiling', N'TaxFilings',   N'1',   N'Approved BIR Form 2550Q (Jun 2026) for Acme Manufacturing Corp.', N'192.168.1.24'),
    (@StaffUser,      N'staff@doublev.ph',      N'Staff',      N'CreateTask',    N'ComplianceTasks', N'1', N'Requested June sales and purchases listing from Acme Manufacturing Corp.', N'192.168.1.31');
END
GO

PRINT 'Seed data applied successfully.';
GO
