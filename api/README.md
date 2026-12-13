# Double V Business Support Services — ASP.NET Core API

SQL-first ASP.NET Core (.NET 9) Web API powered by **Dapper** and **Microsoft SQL Server (T-SQL / SSMS)**.

## Folder Structure
- `Common/` — Shared responses, role & status constants, exceptions, PBKDF2 password hashing, JWT generator
- `Controllers/` — REST endpoints for Auth, Dashboards (4 roles), Clients, Submissions, Tasks, Documents, Users, AuditLogs
- `Database/` — `DbConnectionFactory.cs` and T-SQL scripts (`Database/Scripts/01..05`) ready for SSMS or `Run-Migrations.ps1`
- `DTOs/` — Request/response data transfer objects grouped by domain
- `Mappings/` — Model-to-DTO extension mappings
- `Middlewares/` — Global exception handling middleware
- `Models/` — Domain entities mapped cleanly from T-SQL tables and views
- `Properties/` — `launchSettings.json` (defaults to `http://localhost:5050`)
- `Repositories/` — Dapper data-access interfaces & implementations
- `Services/` — Business logic interfaces & implementations
- `wwwroot/` — Static files & client upload folder

## Running the Database (SSMS or CLI)
1. Open `Database/Scripts/01_CreateDatabase.sql` through `05_SeedData.sql` in **SSMS** and execute in order, **or** run:
   ```powershell
   .\Database\Scripts\Run-Migrations.ps1
   ```
2. Update `ConnectionStrings:DefaultConnection` in `appsettings.json` if using a different SQL Server instance.

## Running the API
```powershell
dotnet run
```
Swagger UI will be available at `http://localhost:5050/swagger`.
