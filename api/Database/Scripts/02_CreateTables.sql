-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 02: Create Core Relational Tables (T-SQL)
-- =============================================================================

USE [DoubleVTaxComplianceDb];
GO

-- 1. Roles (SuperAdmin, Admin, Staff, Client)
IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Roles (
        Id          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Name        NVARCHAR(50)      NOT NULL UNIQUE,
        Description NVARCHAR(255)     NULL,
        CreatedAt   DATETIME2(0)      NOT NULL CONSTRAINT DF_Roles_CreatedAt DEFAULT SYSUTCDATETIME()
    );
END
GO

-- 2. Users
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        Id             INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        RoleId         INT               NOT NULL,
        Email          NVARCHAR(150)     NOT NULL UNIQUE,
        PasswordHash   NVARCHAR(255)     NOT NULL,
        FullName       NVARCHAR(150)     NOT NULL,
        Phone          NVARCHAR(30)      NULL,
        Department     NVARCHAR(100)     NULL,
        AvatarInitials NVARCHAR(10)      NOT NULL CONSTRAINT DF_Users_Initials DEFAULT N'DV',
        IsActive       BIT               NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT 1,
        LastLoginAt    DATETIME2(0)      NULL,
        CreatedAt      DATETIME2(0)      NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt      DATETIME2(0)      NOT NULL CONSTRAINT DF_Users_UpdatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(Id)
    );
END
GO

-- 3. Clients (Company / Taxpayer profiles linked to Client Users)
IF OBJECT_ID(N'dbo.Clients', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Clients (
        Id                INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId            INT               NOT NULL UNIQUE,
        CompanyName       NVARCHAR(200)     NOT NULL,
        TinNumber         NVARCHAR(50)      NOT NULL UNIQUE,
        RdoCode           NVARCHAR(50)      NOT NULL,
        Industry          NVARCHAR(100)     NULL,
        BusinessAddress   NVARCHAR(300)     NULL,
        ContactPerson     NVARCHAR(150)     NULL,
        ContactEmail      NVARCHAR(150)     NULL,
        ContactPhone      NVARCHAR(30)      NULL,
        TaxClassification NVARCHAR(50)      NOT NULL CONSTRAINT DF_Clients_TaxClass DEFAULT N'VAT Registered',
        AssignedStaffId   INT               NULL,
        AssignedAdminId   INT               NULL,
        ComplianceRate    DECIMAL(5,2)      NOT NULL CONSTRAINT DF_Clients_Rate DEFAULT 100.00,
        Status            NVARCHAR(30)      NOT NULL CONSTRAINT DF_Clients_Status DEFAULT N'Active',
        CreatedAt         DATETIME2(0)      NOT NULL CONSTRAINT DF_Clients_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt         DATETIME2(0)      NOT NULL CONSTRAINT DF_Clients_UpdatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_Clients_User  FOREIGN KEY (UserId)          REFERENCES dbo.Users(Id),
        CONSTRAINT FK_Clients_Staff FOREIGN KEY (AssignedStaffId) REFERENCES dbo.Users(Id),
        CONSTRAINT FK_Clients_Admin FOREIGN KEY (AssignedAdminId) REFERENCES dbo.Users(Id)
    );
END
GO

-- 4. Tax Form Types (BIR Returns Catalog)
IF OBJECT_ID(N'dbo.TaxFormTypes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TaxFormTypes (
        Id            INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        FormCode      NVARCHAR(30)      NOT NULL UNIQUE,
        FormName      NVARCHAR(150)     NOT NULL,
        Frequency     NVARCHAR(30)      NOT NULL,
        DefaultDueDay INT               NOT NULL,
        Description   NVARCHAR(300)     NULL,
        IsActive      BIT               NOT NULL CONSTRAINT DF_TaxFormTypes_IsActive DEFAULT 1
    );
END
GO

-- 5. Tax Filings (Upcoming Deadlines & Submissions)
IF OBJECT_ID(N'dbo.TaxFilings', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TaxFilings (
        Id               INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ClientId         INT               NOT NULL,
        TaxFormTypeId    INT               NOT NULL,
        FiscalYear       INT               NOT NULL,
        PeriodLabel      NVARCHAR(50)      NOT NULL,
        DueDate          DATE              NOT NULL,
        SubmittedAt      DATETIME2(0)      NULL,
        Status           NVARCHAR(30)      NOT NULL CONSTRAINT DF_TaxFilings_Status DEFAULT N'Upcoming',
        ReferenceNumber  NVARCHAR(80)      NULL,
        TaxDueAmount     DECIMAL(18,2)     NOT NULL CONSTRAINT DF_TaxFilings_TaxDue DEFAULT 0,
        PreparedByUserId INT               NULL,
        ApprovedByUserId INT               NULL,
        Remarks          NVARCHAR(500)     NULL,
        CreatedAt        DATETIME2(0)      NOT NULL CONSTRAINT DF_TaxFilings_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt        DATETIME2(0)      NOT NULL CONSTRAINT DF_TaxFilings_UpdatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_TaxFilings_Client   FOREIGN KEY (ClientId)         REFERENCES dbo.Clients(Id),
        CONSTRAINT FK_TaxFilings_FormType FOREIGN KEY (TaxFormTypeId)    REFERENCES dbo.TaxFormTypes(Id),
        CONSTRAINT FK_TaxFilings_Prepared FOREIGN KEY (PreparedByUserId) REFERENCES dbo.Users(Id),
        CONSTRAINT FK_TaxFilings_Approved FOREIGN KEY (ApprovedByUserId) REFERENCES dbo.Users(Id)
    );
END
GO

-- 6. Compliance Timelines (Monthly Jan-Dec Progress per Client & FY)
IF OBJECT_ID(N'dbo.ComplianceTimelines', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ComplianceTimelines (
        Id          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ClientId    INT               NOT NULL,
        FiscalYear  INT               NOT NULL,
        MonthNumber INT               NOT NULL,
        MonthLabel  NVARCHAR(15)      NOT NULL,
        Status      NVARCHAR(30)      NOT NULL,
        DueLabel    NVARCHAR(40)      NULL,
        CONSTRAINT UQ_ComplianceTimelines UNIQUE (ClientId, FiscalYear, MonthNumber),
        CONSTRAINT FK_ComplianceTimelines_Client FOREIGN KEY (ClientId) REFERENCES dbo.Clients(Id)
    );
END
GO

-- 7. Compliance Tasks & Requests
IF OBJECT_ID(N'dbo.ComplianceTasks', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ComplianceTasks (
        Id               INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ClientId         INT               NOT NULL,
        Title            NVARCHAR(250)     NOT NULL,
        Description      NVARCHAR(1000)    NULL,
        Category         NVARCHAR(60)      NOT NULL CONSTRAINT DF_ComplianceTasks_Category DEFAULT N'Document Request',
        Priority         NVARCHAR(20)      NOT NULL CONSTRAINT DF_ComplianceTasks_Priority DEFAULT N'Medium',
        Status           NVARCHAR(30)      NOT NULL CONSTRAINT DF_ComplianceTasks_Status DEFAULT N'Open',
        DueDate          DATE              NOT NULL,
        AssignedToUserId INT               NULL,
        CreatedByUserId  INT               NULL,
        IsCompleted      BIT               NOT NULL CONSTRAINT DF_ComplianceTasks_IsCompleted DEFAULT 0,
        CompletedAt      DATETIME2(0)      NULL,
        CreatedAt        DATETIME2(0)      NOT NULL CONSTRAINT DF_ComplianceTasks_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_ComplianceTasks_Client   FOREIGN KEY (ClientId)         REFERENCES dbo.Clients(Id),
        CONSTRAINT FK_ComplianceTasks_Assigned FOREIGN KEY (AssignedToUserId) REFERENCES dbo.Users(Id),
        CONSTRAINT FK_ComplianceTasks_Created  FOREIGN KEY (CreatedByUserId)  REFERENCES dbo.Users(Id)
    );
END
GO

-- 8. Client Documents
IF OBJECT_ID(N'dbo.ClientDocuments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ClientDocuments (
        Id               INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ClientId         INT               NOT NULL,
        TaxFilingId      INT               NULL,
        FileName         NVARCHAR(255)     NOT NULL,
        StoredPath       NVARCHAR(500)     NOT NULL,
        Category         NVARCHAR(80)      NOT NULL,
        FileSizeBytes    BIGINT            NOT NULL CONSTRAINT DF_ClientDocuments_Size DEFAULT 0,
        MimeType         NVARCHAR(100)     NULL,
        Status           NVARCHAR(30)      NOT NULL CONSTRAINT DF_ClientDocuments_Status DEFAULT N'Submitted',
        UploadedByUserId INT               NOT NULL,
        UploadedAt       DATETIME2(0)      NOT NULL CONSTRAINT DF_ClientDocuments_UploadedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_ClientDocuments_Client FOREIGN KEY (ClientId)         REFERENCES dbo.Clients(Id),
        CONSTRAINT FK_ClientDocuments_Filing FOREIGN KEY (TaxFilingId)      REFERENCES dbo.TaxFilings(Id),
        CONSTRAINT FK_ClientDocuments_User   FOREIGN KEY (UploadedByUserId) REFERENCES dbo.Users(Id)
    );
END
GO

-- 9. Audit Logs (SuperAdmin Governance & Security Tracking)
IF OBJECT_ID(N'dbo.AuditLogs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLogs (
        Id         BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId     INT                  NULL,
        UserEmail  NVARCHAR(150)        NULL,
        UserRole   NVARCHAR(50)         NULL,
        Action     NVARCHAR(100)        NOT NULL,
        EntityName NVARCHAR(100)        NOT NULL,
        EntityId   NVARCHAR(50)         NULL,
        Details    NVARCHAR(1000)       NULL,
        IpAddress  NVARCHAR(50)         NULL,
        CreatedAt  DATETIME2(0)         NOT NULL CONSTRAINT DF_AuditLogs_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_AuditLogs_User FOREIGN KEY (UserId) REFERENCES dbo.Users(Id)
    );
END
GO
