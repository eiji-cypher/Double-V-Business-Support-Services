# Double V Business Support Services — Client & Admin Tax Compliance System

Full-stack role-based **Tax Compliance Portal** built for **Double V Business Support Services**, supporting four distinct role dashboards (**SuperAdmin**, **Admin**, **Staff**, and **Client**).

## Tech Stack
- **Frontend (`web/`)**: React 19 + TypeScript + Vite + Tailwind CSS (token-driven design system + pluggable layout registry for easy UI/design imports)
- **Backend (`api/`)**: C# ASP.NET Core (.NET 9) Web API with Dapper, JWT Auth, Swagger, following the clean layered structure (`Common`, `Controllers`, `Database`, `DTOs`, `Mappings`, `Middlewares`, `Models`, `Properties`, `Repositories`, `Services`, `wwwroot`)
- **Database (`api/Database/Scripts/`)**: Microsoft SQL Server (T-SQL / SSMS) with tables, indexes, reporting views, stored procedures, and idempotent seed data

## Pre-Seeded Accounts (`05_SeedData.sql`)
| Role | Count | Email(s) | Password | Workspace |
| --- | --- | --- | --- | --- |
| **SuperAdmin** | 1 | `superadmin@doublev.ph` | `SuperAdmin@123` | Executive Governance Suite |
| **Admin** | 1 | `admin@doublev.ph` | `Admin@123` | Admin Operations Console |
| **Staff** | 20 | `staff1@doublev.ph` .. `staff20@doublev.ph` | `Staff@123` | Compliance Officer Workbench (2 clients each) |
| **Client** | 40 | `client1@doublev.ph` .. `client40@doublev.ph` | `Client@123` | Client Tax Compliance Portal (`Client 1 Corp.` .. `Client 40 Corp.`) |

## Quick Start

### 1. Initialize SQL Server Database (SSMS or PowerShell)
Open `api/Database/Scripts/01_CreateDatabase.sql` through `05_SeedData.sql` in **SSMS** and execute in order, **or** run:
```powershell
.\api\Database\Scripts\Run-Migrations.ps1
```

### 2. Run the ASP.NET Core API (`http://localhost:5050`)
```powershell
cd api
dotnet run
```
Swagger docs: `http://localhost:5050/swagger`

### 3. Run the React + Tailwind Frontend (`http://localhost:5173`)
```powershell
cd web
npm install
npm run dev
```

## Importing / Swapping New UI Designs Later
The frontend is intentionally decoupled so you can import Figma exports, Tailwind templates, or custom shells without rewriting API/business logic:
1. **Colors, KPI cards & surfaces**: Edit or add a `[data-theme="..."]` preset in `web/src/design-system/tokens.css`.
2. **Header / Sidebar / Page Chrome**: Add a new shell component in `web/src/layouts/` and register it in `web/src/layouts/layoutRegistry.ts`.
3. **Reusable UI Blocks**: Drop updated styles into `web/src/design-system/components/`.
