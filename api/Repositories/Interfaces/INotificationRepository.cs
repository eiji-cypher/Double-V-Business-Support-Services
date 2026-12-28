using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface INotificationRepository
{
    Task<IEnumerable<Notification>> GetByUserIdAsync(int userId, int take = 100);
    Task<int> GetUnreadCountAsync(int userId);
    Task<int> CreateAsync(Notification notification);
    Task CreateForRolesAsync(IEnumerable<string> roles, string title, string message, string category);
    Task<bool> SetReadStatusAsync(int notificationId, int userId, bool isRead);
    Task MarkAllAsReadAsync(int userId);
}
