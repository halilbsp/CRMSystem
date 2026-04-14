using CRMSystem.Domain.Entities;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class NotificationsController : ControllerBase
{
    private readonly string _filePath = "notifications.json";
    private readonly JsonSerializerOptions _jsonOptions = new() { WriteIndented = true };

    public NotificationsController()
    {
        // Dosya yoksa oluştur — dosya kilidi hatası almamak için try-catch ile sar
        try
        {
            if (!System.IO.File.Exists(_filePath))
                System.IO.File.WriteAllText(_filePath, "[]");
        }
        catch (IOException)
        {
            // Dosya başka bir process tarafından oluşturuluyorsa sessizce devam et
        }
    }

    /// <summary>
    /// Tüm bildirimleri en yeniden eskiye getirir
    /// </summary>
    [HttpGet]
    public IActionResult GetAll()
    {
        var notifications = ReadNotifications();
        return Ok(notifications.OrderByDescending(n => n.CreatedDate));
    }

    /// <summary>
    /// Okunmamış bildirim sayısını getirir
    /// </summary>
    [HttpGet("unread-count")]
    public IActionResult GetUnreadCount()
    {
        var notifications = ReadNotifications();
        var count = notifications.Count(n => !n.IsRead);
        return Ok(new { count });
    }

    /// <summary>
    /// Tüm bildirimleri okundu olarak işaretle
    /// </summary>
    [HttpPut("mark-all-read")]
    public IActionResult MarkAllAsRead()
    {
        var notifications = ReadNotifications();
        foreach (var n in notifications)
        {
            n.IsRead = true;
            n.ReadAt = DateTime.UtcNow;
        }
        WriteNotifications(notifications);
        return Ok(new { message = "Tüm bildirimler okundu olarak işaretlendi." });
    }

    /// <summary>
    /// Tek bir bildirimi okundu olarak işaretle
    /// </summary>
    [HttpPut("{id}/read")]
    public IActionResult MarkAsRead(Guid id)
    {
        var notifications = ReadNotifications();
        var notification = notifications.FirstOrDefault(n => n.Id == id);
        if (notification == null) return NotFound();

        notification.IsRead = true;
        notification.ReadAt = DateTime.UtcNow;
        WriteNotifications(notifications);

        return Ok(new { message = "Bildirim okundu olarak işaretlendi." });
    }

    // 🌟 Dosya kilidi sorununu çözen güvenli okuma
    private List<Notification> ReadNotifications()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath)) return new List<Notification>();

            using var stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var json = reader.ReadToEnd();
            return JsonSerializer.Deserialize<List<Notification>>(json) ?? new List<Notification>();
        }
        catch (Exception)
        {
            return new List<Notification>();
        }
    }

    // 🌟 Dosya kilidi sorununu çözen güvenli yazma
    private void WriteNotifications(List<Notification> notifications)
    {
        try
        {
            using var stream = new FileStream(_filePath, FileMode.Create, FileAccess.Write, FileShare.ReadWrite);
            using var writer = new StreamWriter(stream, Encoding.UTF8);
            writer.Write(JsonSerializer.Serialize(notifications, _jsonOptions));
        }
        catch (IOException ex)
        {
            Console.Error.WriteLine($"⚠️ Bildirim yazma hatası: {ex.Message}");
        }
    }
}
