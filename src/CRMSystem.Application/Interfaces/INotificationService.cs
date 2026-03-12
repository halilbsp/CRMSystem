using System.Threading.Tasks;

namespace CRMSystem.Application.Interfaces;

/// <summary>
/// Sistem genelinde gerçek zamanlı bildirim gönderme işlemlerini soyutlar.
/// </summary>
public interface INotificationService
{
    // Belirli bir kullanıcıya bildirim gönderir
    Task SendNotificationAsync(string userId, string message);
    
    // Sisteme bağlı olan herkese genel bir bildirim gönderir
    Task SendNotificationToAllAsync(string message);
}