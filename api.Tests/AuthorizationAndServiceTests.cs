using DoubleV.Api.Common.Constants;
using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.DTOs.Archive;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.DTOs.Profile;
using DoubleV.Api.DTOs.Users;
using DoubleV.Api.Models;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Implementations;
using Microsoft.AspNetCore.Http;
using Moq;
using Xunit;

namespace DoubleV.Api.Tests;

public class AuthorizationAndServiceTests
{
    [Fact]
    public async Task ArchiveService_ClientRole_ThrowsForbidden()
    {
        var svc = CreateArchiveService();

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.ArchiveAsync(new ArchiveItemRequestDto { EntityType = "ComplianceTask", EntityId = 1 }, 5, "client@acme.ph", Roles.Client));

        Assert.Equal(StatusCodes.Status403Forbidden, ex.StatusCode);
    }

    [Fact]
    public async Task ArchiveService_AdminArchivingSuperAdmin_ThrowsForbidden()
    {
        var userRepo = new Mock<IUserRepository>();
        userRepo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(new User { Id = 1, RoleName = Roles.SuperAdmin, IsActive = true });

        var svc = CreateArchiveService(userRepo: userRepo.Object);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.ArchiveAsync(new ArchiveItemRequestDto { EntityType = "User", EntityId = 1 }, 2, "admin@doublev.ph", Roles.Admin));

        Assert.Equal(StatusCodes.Status403Forbidden, ex.StatusCode);
    }

    [Fact]
    public async Task ArchiveService_StaffArchivingUnassignedClientFiling_ThrowsForbidden()
    {
        var filingRepo = new Mock<ITaxFilingRepository>();
        filingRepo.Setup(r => r.GetByIdAsync(10)).ReturnsAsync(new TaxFiling { Id = 10, ClientId = 99 });

        var clientRepo = new Mock<IClientRepository>();
        clientRepo.Setup(r => r.GetByIdAsync(99)).ReturnsAsync(new ClientProfile { Id = 99, AssignedStaffId = 777 });

        var svc = CreateArchiveService(clientRepo: clientRepo.Object, filingRepo: filingRepo.Object);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.ArchiveAsync(new ArchiveItemRequestDto { EntityType = "TaxFiling", EntityId = 10 }, 3, "staff@doublev.ph", Roles.Staff));

        Assert.Equal(StatusCodes.Status403Forbidden, ex.StatusCode);
    }

    [Fact]
    public async Task ComplianceService_ClientTogglingOtherClientsTask_ThrowsForbidden()
    {
        var taskRepo = new Mock<ITaskRepository>();
        taskRepo.Setup(r => r.GetByIdAsync(42)).ReturnsAsync(new ComplianceTask { Id = 42, ClientId = 2, Title = "Other Tenant Task" });

        var clientRepo = new Mock<IClientRepository>();
        clientRepo.Setup(r => r.GetByIdAsync(2)).ReturnsAsync(new ClientProfile { Id = 2, UserId = 999 });

        var svc = CreateComplianceService(clientRepo: clientRepo.Object, taskRepo: taskRepo.Object);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.ToggleTaskCompletionAsync(42, true, 5, "client@acme.ph", Roles.Client));

        Assert.Equal(StatusCodes.Status403Forbidden, ex.StatusCode);
    }

    [Fact]
    public async Task ComplianceService_StaffMarkingFilingAsFiled_ThrowsForbidden()
    {
        var filingRepo = new Mock<ITaxFilingRepository>();
        filingRepo.Setup(r => r.GetByIdAsync(7)).ReturnsAsync(new TaxFiling { Id = 7, ClientId = 1, Status = ComplianceStatuses.InReview });

        var clientRepo = new Mock<IClientRepository>();
        clientRepo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(new ClientProfile { Id = 1, AssignedStaffId = 3 });

        var svc = CreateComplianceService(clientRepo: clientRepo.Object, filingRepo: filingRepo.Object);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.UpdateFilingStatusAsync(7, new UpdateFilingStatusDto { Status = ComplianceStatuses.Filed }, 3, "staff@doublev.ph", Roles.Staff));

        Assert.Equal(StatusCodes.Status403Forbidden, ex.StatusCode);
    }

    [Fact]
    public async Task ComplianceService_UploadDocument_RejectsDangerousExtension()
    {
        var clientRepo = new Mock<IClientRepository>();
        clientRepo.Setup(r => r.GetByUserIdAsync(5)).ReturnsAsync(new ClientProfile { Id = 1, UserId = 5 });

        var svc = CreateComplianceService(clientRepo: clientRepo.Object);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.UploadDocumentRecordAsync(new CreateDocumentRecordDto
            {
                FileName = "malicious.svg",
                Category = "Supporting Document",
                FileSizeBytes = 1024
            }, 5, "client@acme.ph", Roles.Client));

        Assert.Equal(StatusCodes.Status400BadRequest, ex.StatusCode);
    }

    [Fact]
    public async Task UserManagementService_SuperAdminCannotDeactivateOrDemoteSelf()
    {
        var userRepo = new Mock<IUserRepository>();
        userRepo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(new User { Id = 1, Email = "superadmin@doublev.ph", RoleName = Roles.SuperAdmin, IsActive = true });

        var svc = new UserManagementService(userRepo.Object, Mock.Of<IClientRepository>(), Mock.Of<IAuditLogRepository>());

        var exDemote = await Assert.ThrowsAsync<AppException>(() =>
            svc.UpdateUserAsync(1, new UpdateUserDto { Email = "superadmin@doublev.ph", FullName = "Victoria", Role = Roles.Admin, IsActive = true }, 1, "superadmin@doublev.ph", Roles.SuperAdmin));
        Assert.Equal(StatusCodes.Status400BadRequest, exDemote.StatusCode);

        var exDeactivate = await Assert.ThrowsAsync<AppException>(() =>
            svc.UpdateUserAsync(1, new UpdateUserDto { Email = "superadmin@doublev.ph", FullName = "Victoria", Role = Roles.SuperAdmin, IsActive = false }, 1, "superadmin@doublev.ph", Roles.SuperAdmin));
        Assert.Equal(StatusCodes.Status400BadRequest, exDeactivate.StatusCode);
    }

    [Fact]
    public async Task ProfileSettingsService_ConcurrentReview_ThrowsConflict()
    {
        var changeRepo = new Mock<IProfileChangeRepository>();
        changeRepo.Setup(r => r.GetByIdAsync(12)).ReturnsAsync(new ProfileChangeRequest
        {
            Id = 12,
            RequesterUserId = 5,
            RequesterEmail = "client@acme.ph",
            Status = "Pending",
            CurrentValuesJson = "{}",
            ProposedValuesJson = "{}"
        });
        changeRepo.Setup(r => r.UpdateReviewAsync(12, "Approved", 2, It.IsAny<string?>())).ReturnsAsync(false);

        var svc = new ProfileSettingsService(
            Mock.Of<IUserRepository>(),
            Mock.Of<IClientRepository>(),
            changeRepo.Object,
            Mock.Of<INotificationRepository>(),
            Mock.Of<IAuditLogRepository>());

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            svc.ReviewChangeRequestAsync(12, new ReviewChangeRequestDto { Approve = true }, 2, "admin@doublev.ph", Roles.Admin));

        Assert.Equal(StatusCodes.Status409Conflict, ex.StatusCode);
    }

    private static ArchiveService CreateArchiveService(
        IArchiveRepository? archiveRepo = null,
        IUserRepository? userRepo = null,
        IClientRepository? clientRepo = null,
        ITaxFilingRepository? filingRepo = null,
        ITaskRepository? taskRepo = null,
        IDocumentRepository? docRepo = null) =>
        new(
            archiveRepo ?? Mock.Of<IArchiveRepository>(),
            userRepo ?? Mock.Of<IUserRepository>(),
            clientRepo ?? Mock.Of<IClientRepository>(),
            filingRepo ?? Mock.Of<ITaxFilingRepository>(),
            taskRepo ?? Mock.Of<ITaskRepository>(),
            docRepo ?? Mock.Of<IDocumentRepository>(),
            Mock.Of<IAuditLogRepository>(),
            Mock.Of<INotificationRepository>());

    private static ComplianceService CreateComplianceService(
        IClientRepository? clientRepo = null,
        ITaxFilingRepository? filingRepo = null,
        ITaskRepository? taskRepo = null,
        IDocumentRepository? docRepo = null) =>
        new(
            clientRepo ?? Mock.Of<IClientRepository>(),
            filingRepo ?? Mock.Of<ITaxFilingRepository>(),
            taskRepo ?? Mock.Of<ITaskRepository>(),
            docRepo ?? Mock.Of<IDocumentRepository>(),
            Mock.Of<IAuditLogRepository>());
}

