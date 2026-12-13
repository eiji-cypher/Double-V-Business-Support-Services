-- =============================================================================
-- Double V Business Support Services - Client & Admin Tax Compliance System
-- Script 01: Create Database (Microsoft SQL Server / SSMS / T-SQL)
-- =============================================================================

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'DoubleVTaxComplianceDb')
BEGIN
    CREATE DATABASE [DoubleVTaxComplianceDb];
    PRINT 'Database [DoubleVTaxComplianceDb] created successfully.';
END
ELSE
BEGIN
    PRINT 'Database [DoubleVTaxComplianceDb] already exists.';
END
GO
