using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using CRMSystem.WebAPI.Hubs;
using Microsoft.AspNetCore.SignalR;

namespace CRMSystem.WebAPI.Services;

public class SignalRNotificationService : INotificationService
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public SignalRNotificationService(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task SendNotificationAsync(string userId, string message)
    {
        // JWT Token içindeki NameIdentifier (Sub) claim'i otomatik olarak userId'ye eşleşir
        await _hubContext.Clients.User(userId).SendAsync("ReceiveNotification", message);
    }

    public async Task SendNotificationToAllAsync(string message)
    {
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", message);
    }
}