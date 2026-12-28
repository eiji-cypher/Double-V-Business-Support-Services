using System.Text.Json;
using DoubleV.Api.DTOs.Archive;
using DoubleV.Api.DTOs.Auth;
using DoubleV.Api.DTOs.Clients;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.DTOs.Notifications;
using DoubleV.Api.DTOs.Profile;
using DoubleV.Api.DTOs.Users;
using DoubleV.Api.Models;

namespace DoubleV.Api.Mappings;

public static class DomainMappings
{
    public static AuthUserDto ToAuthUserDto(this User user, ClientProfile? client = null) => new()
    {
        Id = user.Id,
        Email = user.Email,
        FullName = user.FullName,
        Role = user.RoleName,
        Department = user.Department,
        AvatarInitials = user.AvatarInitials,
        ClientId = client?.Id,
        CompanyName = client?.CompanyName
    };

    public static UserSummaryDto ToUserSummaryDto(this User user) => new()
    {
        Id = user.Id,
        Email = user.Email,
        FullName = user.FullName,
        Role = user.RoleName,
        Phone = user.Phone,
        Department = user.Department,
        AvatarInitials = user.AvatarInitials,
        IsActive = user.IsActive,
        LastLoginAt = user.LastLoginAt,
        CreatedAt = user.CreatedAt
    };

    public static ClientSummaryDto ToClientSummaryDto(this ClientProfile client) => new()
    {
        Id = client.Id,
        UserId = client.UserId,
        CompanyName = client.CompanyName,
        TinNumber = client.TinNumber,
        RdoCode = client.RdoCode,
        Industry = client.Industry,
        BusinessAddress = client.BusinessAddress,
        ContactPerson = client.ContactPerson,
        ContactEmail = client.ContactEmail,
        ContactPhone = client.ContactPhone,
        TaxClassification = client.TaxClassification,
        AssignedStaffId = client.AssignedStaffId,
        AssignedStaffName = client.AssignedStaffName,
        AssignedAdminId = client.AssignedAdminId,
        AssignedAdminName = client.AssignedAdminName,
        ComplianceRate = client.ComplianceRate,
        Status = client.Status,
        FiledCount = client.FiledCount,
        UpcomingCount = client.UpcomingCount,
        ActionRequiredCount = client.ActionRequiredCount,
        OpenRequestsCount = client.OpenRequestsCount
    };

    public static TaxFormTypeDto ToDto(this TaxFormType item) => new()
    {
        Id = item.Id,
        FormCode = item.FormCode,
        FormName = item.FormName,
        Frequency = item.Frequency,
        DefaultDueDay = item.DefaultDueDay,
        Description = item.Description,
        IsActive = item.IsActive
    };

    public static TimelineItemDto ToDto(this ComplianceTimelineItem item) => new()
    {
        Id = item.Id,
        MonthNumber = item.MonthNumber,
        MonthLabel = item.MonthLabel,
        Status = item.Status,
        DueLabel = item.DueLabel
    };

    public static TaxFilingDto ToDto(this TaxFiling filing) => new()
    {
        Id = filing.Id,
        ClientId = filing.ClientId,
        CompanyName = filing.CompanyName,
        FormCode = filing.FormCode,
        FormName = filing.FormName,
        DisplayTitle = $"{filing.FormName} (BIR Form {filing.FormCode})",
        FiscalYear = filing.FiscalYear,
        PeriodLabel = filing.PeriodLabel,
        DueDate = filing.DueDate,
        SubmittedAt = filing.SubmittedAt,
        Status = filing.Status,
        ReferenceNumber = filing.ReferenceNumber,
        TaxDueAmount = filing.TaxDueAmount,
        PreparedByName = filing.PreparedByName,
        ApprovedByName = filing.ApprovedByName,
        Remarks = filing.Remarks
    };

    public static ComplianceTaskDto ToDto(this ComplianceTask task) => new()
    {
        Id = task.Id,
        ClientId = task.ClientId,
        CompanyName = task.CompanyName,
        Title = task.Title,
        Description = task.Description,
        Category = task.Category,
        Priority = task.Priority,
        Status = task.Status,
        DueDate = task.DueDate,
        AssignedToName = task.AssignedToName,
        IsCompleted = task.IsCompleted,
        CompletedAt = task.CompletedAt
    };

    public static ClientDocumentDto ToDto(this ClientDocument doc) => new()
    {
        Id = doc.Id,
        ClientId = doc.ClientId,
        CompanyName = doc.CompanyName,
        TaxFilingId = doc.TaxFilingId,
        FileName = doc.FileName,
        Category = doc.Category,
        FileSizeBytes = doc.FileSizeBytes,
        Status = doc.Status,
        UploadedByName = doc.UploadedByName,
        UploadedAt = doc.UploadedAt
    };

    public static AuditLogDto ToDto(this AuditLog log) => new()
    {
        Id = log.Id,
        UserEmail = log.UserEmail,
        UserRole = log.UserRole,
        Action = log.Action,
        EntityName = log.EntityName,
        EntityId = log.EntityId,
        Details = log.Details,
        IpAddress = log.IpAddress,
        CreatedAt = log.CreatedAt
    };

    public static NotificationDto ToDto(this Notification item) => new()
    {
        Id = item.Id,
        Title = item.Title,
        Message = item.Message,
        Category = item.Category,
        IsRead = item.IsRead,
        ReadAt = item.ReadAt,
        CreatedAt = item.CreatedAt
    };

    public static ProfileChangeRequestDto ToDto(this ProfileChangeRequest req)
    {
        var current = SafeDeserializeMap(req.CurrentValuesJson);
        var proposed = SafeDeserializeMap(req.ProposedValuesJson);

        return new ProfileChangeRequestDto
        {
            Id = req.Id,
            RequesterUserId = req.RequesterUserId,
            RequesterName = req.RequesterName,
            RequesterEmail = req.RequesterEmail,
            RequesterRole = req.RequesterRole,
            TargetClientId = req.TargetClientId,
            CompanyName = req.CompanyName,
            CurrentValues = current,
            ProposedValues = proposed,
            Status = req.Status,
            ReviewerName = req.ReviewerName,
            ReviewNotes = req.ReviewNotes,
            CreatedAt = req.CreatedAt,
            ReviewedAt = req.ReviewedAt
        };
    }

    private static Dictionary<string, string?> SafeDeserializeMap(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return new Dictionary<string, string?>();
        }

        try
        {
            return JsonSerializer.Deserialize<Dictionary<string, string?>>(json) ?? new Dictionary<string, string?>();
        }
        catch (JsonException)
        {
            return new Dictionary<string, string?>();
        }
    }

    public static ArchivedRecordDto ToDto(this ArchivedRecord rec) => new()
    {
        EntityType = rec.EntityType,
        EntityId = rec.EntityId,
        Title = rec.Title,
        Subtitle = rec.Subtitle,
        ArchivedAt = rec.ArchivedAt,
        ArchivedByName = rec.ArchivedByName,
        ArchiveReason = rec.ArchiveReason
    };
}
