param(
    [string]$Server = "(localdb)\MSSQLLocalDB"
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$scripts = @(
    "01_CreateDatabase.sql",
    "02_CreateTables.sql",
    "03_CreateIndexesAndViews.sql",
    "04_CreateStoredProcedures.sql",
    "05_SeedData.sql",
    "06_ArchiveNotificationsAndApprovals.sql",
    "07_HardeningAndDomainFixes.sql"
)

foreach ($file in $scripts) {
    $fullPath = Join-Path $scriptDir $file
    Write-Host "Running $file against $Server ..." -ForegroundColor Cyan
    sqlcmd -S $Server -E -b -i $fullPath
    if ($LASTEXITCODE -ne 0) {
        throw "Failed executing $file"
    }
}

Write-Host "All T-SQL scripts executed successfully on $Server!" -ForegroundColor Green
