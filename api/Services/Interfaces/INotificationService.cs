using DoubleV.Api.DTOs.Notifications;

namespace DoubleV.Api.Services.Interfaces;

public interface INotificationService
{
    Task<NotificationFeedDto> GetMyNotificationsAsync(int userId, int take = 100);
    Task SetReadStatusAsync(int notificationId, int userId, bool isRead);
    Task MarkAllAsReadAsync(int userId);
}
