using DoubleV.Api.Common;
using DoubleV.Api.DTOs.Notifications;
using DoubleV.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoubleV.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<NotificationFeedDto>>> GetMyNotifications([FromQuery] int take = 100)
    {
        var feed = await _notificationService.GetMyNotificationsAsync(User.GetUserId(), Math.Clamp(take, 1, 200));
        return Ok(ApiResponse<NotificationFeedDto>.Ok(feed));
    }

    [HttpPatch("{notificationId:int}/read")]
    public async Task<ActionResult<ApiResponse<object>>> SetReadStatus(int notificationId, [FromQuery] bool isRead)
    {
        await _notificationService.SetReadStatusAsync(notificationId, User.GetUserId(), isRead);
        return Ok(ApiResponse<object>.Ok(
            new { notificationId, isRead },
            isRead ? "Marked as read." : "Marked as unread."));
    }

    [HttpPatch("mark-all-read")]
    public async Task<ActionResult<ApiResponse<object>>> MarkAllAsRead()
    {
        await _notificationService.MarkAllAsReadAsync(User.GetUserId());
        return Ok(ApiResponse<object>.Ok(new { markedAll = true }, "All notifications marked as read."));
    }
}
