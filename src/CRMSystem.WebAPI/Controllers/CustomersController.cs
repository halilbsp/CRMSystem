using CRMSystem.Domain.Entities;
using CRMSystem.WebAPI.Hubs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class CustomersController : ControllerBase
{
    private readonly string _filePath = "customers.json";
    private readonly string _activityLogPath = "activities.json";
    private readonly string _notificationsPath = "notifications.json";
    private readonly JsonSerializerOptions _jsonOptions = new() { WriteIndented = true };
    private readonly IHubContext<NotificationHub> _hubContext;

    public CustomersController(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;

        try
        {
            if (!System.IO.File.Exists(_filePath))
                System.IO.File.WriteAllText(_filePath, "[]");
            if (!System.IO.File.Exists(_activityLogPath))
                System.IO.File.WriteAllText(_activityLogPath, "[]");
            if (!System.IO.File.Exists(_notificationsPath))
                System.IO.File.WriteAllText(_notificationsPath, "[]");
        }
        catch (IOException) { /* Dosya başka process tarafından oluşturuluyorsa sessizce devam et */ }
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();
        return Ok(customers);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Customer customer)
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        customer.Id = Guid.NewGuid();
        customers.Add(customer);

        System.IO.File.WriteAllText(_filePath, JsonSerializer.Serialize(customers, _jsonOptions));

        // 📝 Aktivite Logu Yaz
        WriteActivityLog("Müşteri Eklendi", "Customer", customer.Id.ToString(), $"{customer.Name} ({customer.Company}) sisteme eklendi.");

        // 🔔 SignalR Bildirim Gönder
        var message = $"🆕 Yeni müşteri eklendi: {customer.Name}";
        WriteNotification("Yeni Müşteri", message);
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Yeni Müşteri", message, time = DateTime.UtcNow });

        return Ok(new { message = "Müşteri başarıyla JSON'a eklendi!", data = customer });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] Customer updatedCustomer)
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var index = customers.FindIndex(c => c.Id == id);
        if (index == -1) return NotFound(new { message = "Müşteri bulunamadı!" });

        var oldName = customers[index].Name;

        customers[index].Name = updatedCustomer.Name;
        customers[index].Company = updatedCustomer.Company;
        customers[index].Email = updatedCustomer.Email;
        customers[index].Status = updatedCustomer.Status;
        customers[index].LastModifiedAt = DateTime.UtcNow;
        customers[index].Segment = updatedCustomer.Segment;

        System.IO.File.WriteAllText(_filePath, JsonSerializer.Serialize(customers, _jsonOptions));

        WriteActivityLog("Müşteri Güncellendi", "Customer", id.ToString(), $"{oldName} bilgileri güncellendi.");

        // 🔔 SignalR Bildirim Gönder
        var message = $"✏️ Müşteri güncellendi: {oldName}";
        WriteNotification("Müşteri Güncellendi", message);
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Müşteri Güncellendi", message, time = DateTime.UtcNow });

        return Ok(new { message = "Müşteri başarıyla güncellendi!" });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var customer = customers.FirstOrDefault(c => c.Id == id);
        if (customer == null) return NotFound(new { message = "Müşteri bulunamadı!" });

        var deletedName = customer.Name;
        customers.Remove(customer);

        System.IO.File.WriteAllText(_filePath, JsonSerializer.Serialize(customers, _jsonOptions));

        WriteActivityLog("Müşteri Silindi", "Customer", id.ToString(), $"{deletedName} sistemden kaldırıldı.");

        // 🔔 SignalR Bildirim Gönder
        var message = $"🗑️ Müşteri silindi: {deletedName}";
        WriteNotification("Müşteri Silindi", message);
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Müşteri Silindi", message, time = DateTime.UtcNow });

        return Ok(new { message = "Müşteri başarıyla silindi!" });
    }

    [HttpGet("stats")]
    public IActionResult GetStats()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var stats = new
        {
            totalCustomers = customers.Count,
            activeCustomers = customers.Count(c => c.Status == "Aktif"),
            passiveCustomers = customers.Count(c => c.Status != "Aktif")
        };

        return Ok(stats);
    }

    [HttpGet("contact-by-label")]
    public IActionResult GetContactByLabelChartData()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var data = customers.GroupBy(c => c.Status)
                           .Select(g => new { label = g.Key ?? "Belirtilmemiş", value = g.Count() })
                           .ToList();

        return Ok(data);
    }

    [HttpGet("deals-by-pipeline")]
    public IActionResult GetDealsByPipelineChartData()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var data = new List<object>
        {
            new { label = "Toplam Görüşme", value = customers.Count },
            new { label = "Yeni (Son 30 Gün)", value = customers.Count(c => c.CreatedDate >= DateTime.UtcNow.AddDays(-30)) },
            new { label = "İşlem Bekleyen", value = customers.Count(c => c.Status != "Aktif") },
            new { label = "Kazanılan (Aktif)", value = customers.Count(c => c.Status == "Aktif") }
        };

        return Ok(data);
    }

    [HttpGet("trends")]
    public IActionResult GetTrends()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var last6Months = Enumerable.Range(0, 6)
                                     .Select(i => DateTime.UtcNow.AddMonths(-i).ToString("MMM"))
                                     .Reverse()
                                     .ToList();

        var personTrend = last6Months.Select(m => customers.Count(c => c.CreatedDate.ToString("MMM") == m)).ToList();
        var wonTrend = last6Months.Select(m => customers.Count(c => c.CreatedDate.ToString("MMM") == m && c.Status == "Aktif")).ToList();
        var lostTrend = last6Months.Select(m => customers.Count(c => c.CreatedDate.ToString("MMM") == m && c.Status != "Aktif")).ToList();

        return Ok(new
        {
            labels = last6Months,
            personTrend = personTrend,
            wonTrend = wonTrend,
            lostTrend = lostTrend
        });
    }

    [HttpGet("segmentation")]
    public IActionResult GetSegmentationChartData()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var kurumsal = customers.Count(c => c.Segment == "Kurumsal");
        var bireysel = customers.Count(c => c.Segment == "Bireysel" || string.IsNullOrEmpty(c.Segment));

        var data = new List<object>
        {
            new { label = "Kurumsal Firmalar", value = kurumsal == 0 ? 1 : kurumsal },
            new { label = "Bireysel / KOBİ", value = bireysel == 0 ? 1 : bireysel }
        };

        return Ok(data);
    }

    // ────────────────────────────────── Yardımcı Metotlar ──────────────────────────────────

    private void WriteActivityLog(string action, string entityName, string entityId, string details)
    {
        try
        {
            var logJson = SafeReadFile(_activityLogPath);
            var logs = JsonSerializer.Deserialize<List<ActivityLog>>(logJson) ?? new List<ActivityLog>();

            logs.Add(new ActivityLog
            {
                Id = Guid.NewGuid(),
                Action = action,
                EntityName = entityName,
                EntityId = entityId,
                Details = details,
                UserId = "Admin",
                CreatedDate = DateTime.UtcNow
            });

            SafeWriteFile(_activityLogPath, JsonSerializer.Serialize(logs, _jsonOptions));
        }
        catch (Exception ex) { Console.Error.WriteLine($"⚠️ Aktivite log hatası: {ex.Message}"); }
    }

    private void WriteNotification(string title, string message)
    {
        try
        {
            var json = SafeReadFile(_notificationsPath);
            var notifications = JsonSerializer.Deserialize<List<Notification>>(json) ?? new List<Notification>();

            notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = "Admin",
                Title = title,
                Message = message,
                IsRead = false,
                CreatedDate = DateTime.UtcNow
            });

            SafeWriteFile(_notificationsPath, JsonSerializer.Serialize(notifications, _jsonOptions));
        }
        catch (Exception ex) { Console.Error.WriteLine($"⚠️ Bildirim yazma hatası: {ex.Message}"); }
    }

    // 🌟 Dosya kilidi sorununu çözen güvenli okuma/yazma
    private static string SafeReadFile(string path)
    {
        if (!System.IO.File.Exists(path)) return "[]";
        using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return reader.ReadToEnd();
    }

    private static void SafeWriteFile(string path, string content)
    {
        using var stream = new FileStream(path, FileMode.Create, FileAccess.Write, FileShare.ReadWrite);
        using var writer = new StreamWriter(stream, Encoding.UTF8);
        writer.Write(content);
    }
}