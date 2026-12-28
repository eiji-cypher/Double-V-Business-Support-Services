# Double V Business Support Services — ASP.NET Core API

SQL-first ASP.NET Core (.NET 9) Web API powered by **Dapper** and **Microsoft SQL Server (T-SQL / SSMS)**.

## Folder Structure
- `Common/` — Shared responses, role & status whitelists, exceptions, PBKDF2 password hashing, JWT generator, `AvatarHelper`
- `Controllers/` — REST endpoints for Auth, Dashboards (4 roles), Clients, Submissions, Tasks, Documents, Users, AuditLogs, Notifications, Settings, and Archive
- `Database/` — `DbConnectionFactory.cs` and idempotent T-SQL scripts (`Database/Scripts/01..07`) ready for SSMS or `Run-Migrations.ps1`
- `DTOs/` — Validated request/response data transfer objects grouped by domain
- `Mappings/` — Model-to-DTO extension mappings
- `Middlewares/` — Global exception handling middleware
- `Models/` — Domain entities mapped cleanly from T-SQL tables and views
- `Properties/` — `launchSettings.json` (defaults to `http://localhost:5050`)
- `Repositories/` — Dapper data-access interfaces & implementations
- `Services/` — Business logic with role-based and object-level authorization

## Running the Database (SSMS or CLI)
1. Execute `Database/Scripts/01_CreateDatabase.sql` through `07_HardeningAndDomainFixes.sql` in **SSMS**, **or** run:
   ```powershell
   .\Database\Scripts\Run-Migrations.ps1
   ```
2. Update `ConnectionStrings:DefaultConnection` in `appsettings.json` if using a different SQL Server instance.

## Running the API & Tests
```powershell
# Run API (Swagger at http://localhost:5050/swagger)
dotnet run

# Run xUnit unit & HTTP integration tests
dotnet test ..\api.Tests\DoubleVBusinessSupportServices.Api.Tests.csproj
```
