using DoubleV.Api.Common.Exceptions;
using DoubleV.Api.DTOs.Notifications;
using DoubleV.Api.Mappings;
using DoubleV.Api.Repositories.Interfaces;
using DoubleV.Api.Services.Interfaces;

namespace DoubleV.Api.Services.Implementations;

public class NotificationService : INotificationService
{
    private readonly INotificationRepository _notificationRepository;

    public NotificationService(INotificationRepository notificationRepository)
    {
        _notificationRepository = notificationRepository;
    }

    public async Task<NotificationFeedDto> GetMyNotificationsAsync(int userId, int take = 100)
    {
        var items = (await _notificationRepository.GetByUserIdAsync(userId, take)).Select(n => n.ToDto()).ToList();
        var unread = await _notificationRepository.GetUnreadCountAsync(userId);
        return new NotificationFeedDto
        {
            UnreadCount = unread,
            Items = items
        };
    }

    public async Task SetReadStatusAsync(int notificationId, int userId, bool isRead)
    {
        bool updated = await _notificationRepository.SetReadStatusAsync(notificationId, userId, isRead);
        if (!updated)
        {
            throw new AppException("Notification not found.", StatusCodes.Status404NotFound);
        }
    }

    public async Task MarkAllAsReadAsync(int userId)
    {
        await _notificationRepository.MarkAllAsReadAsync(userId);
    }
}
