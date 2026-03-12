using System;
using CRMSystem.Domain.Common;

namespace CRMSystem.Domain.Entities;

public class Notification : BaseEntity
{
    // Bildirimin kime ait olduğu
    public string UserId { get; set; } = string.Empty;
    
    // Bildirim Başlığı (Örn: "Yeni Görev Atandı")
    public string Title { get; set; } = string.Empty;
    
    // Bildirim İçeriği
    public string Message { get; set; } = string.Empty;
    
    public bool IsRead { get; set; } = false;
    
    public DateTime? ReadAt { get; set; }
}