using CRMSystem.Domain.Entities;
using CRMSystem.Domain.Enums;
using CRMSystem.WebAPI.Hubs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class TasksController : ControllerBase
{
    private readonly string _filePath = "tasks.json";
    private readonly string _activityLogPath = "activities.json";
    private readonly string _notificationsPath = "notifications.json";
    private readonly JsonSerializerOptions _jsonOptions;
    private readonly IHubContext<NotificationHub> _hubContext;

    public TasksController(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
        _jsonOptions = new JsonSerializerOptions
        {
            WriteIndented = true,
            Converters = { new JsonStringEnumConverter() },
            PropertyNameCaseInsensitive = true
        };

        try
        {
            if (!System.IO.File.Exists(_filePath))
            {
                var seedTasks = GetSeedTasks();
                SafeWriteFile(_filePath, JsonSerializer.Serialize(seedTasks, _jsonOptions));
            }
        }
        catch (IOException) { }
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var tasks = SafeReadTasks();
        return Ok(tasks.OrderByDescending(t => t.CreatedDate));
    }

    [HttpGet("{id}")]
    public IActionResult GetById(Guid id)
    {
        var tasks = SafeReadTasks();
        var task = tasks.FirstOrDefault(t => t.Id == id);
        if (task == null) return NotFound(new { message = "Görev bulunamadı!" });
        return Ok(task);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CrmTask task)
    {
        var tasks = SafeReadTasks();

        task.Id = Guid.NewGuid();
        task.CreatedDate = DateTime.UtcNow;
        if (task.DueDate == default) task.DueDate = DateTime.UtcNow.AddDays(1);
        tasks.Add(task);

        SafeWriteFile(_filePath, JsonSerializer.Serialize(tasks, _jsonOptions));

        WriteActivityLog("Görev Eklendi", "CrmTask", task.Id.ToString(), $"Yeni görev eklendi: {task.Title}");
        WriteNotification("Yeni Görev", $"📝 Yeni görev atandı: {task.Title}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Yeni Görev", message = $"📝 Yeni görev atandı: {task.Title}", time = DateTime.UtcNow });

        return Ok(new { message = "Görev başarıyla oluşturuldu!", data = task });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] CrmTask updatedTask)
    {
        var tasks = SafeReadTasks();
        var index = tasks.FindIndex(t => t.Id == id);
        if (index == -1) return NotFound(new { message = "Görev bulunamadı!" });

        var oldTask = tasks[index];
        bool statusChanged = oldTask.IsCompleted != updatedTask.IsCompleted;

        tasks[index].Title = updatedTask.Title;
        tasks[index].Description = updatedTask.Description;
        tasks[index].DueDate = updatedTask.DueDate;
        tasks[index].IsCompleted = updatedTask.IsCompleted;
        tasks[index].Priority = updatedTask.Priority;
        tasks[index].LastModifiedAt = DateTime.UtcNow;

        SafeWriteFile(_filePath, JsonSerializer.Serialize(tasks, _jsonOptions));

        if (statusChanged)
        {
            string statusMsg = updatedTask.IsCompleted ? "Tamamlandı" : "Yeniden Açıldı";
            WriteActivityLog($"Görev {statusMsg}", "CrmTask", id.ToString(), $"Görev durumu güncellendi: {updatedTask.Title}");
            WriteNotification("Görev Güncellemesi", $"✅ Görev {statusMsg}: {updatedTask.Title}");
            await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Görev Güncellemesi", message = $"✅ Görev {statusMsg}: {updatedTask.Title}", time = DateTime.UtcNow });
        }
        else
        {
            WriteActivityLog("Görev Güncellendi", "CrmTask", id.ToString(), $"{updatedTask.Title} detayları güncellendi.");
        }

        return Ok(new { message = "Görev başarıyla güncellendi!" });
    }

    [HttpPut("{id}/toggle")]
    public async Task<IActionResult> ToggleComplete(Guid id)
    {
        var tasks = SafeReadTasks();
        var task = tasks.FirstOrDefault(t => t.Id == id);
        if (task == null) return NotFound(new { message = "Görev bulunamadı!" });

        task.IsCompleted = !task.IsCompleted;
        task.LastModifiedAt = DateTime.UtcNow;

        SafeWriteFile(_filePath, JsonSerializer.Serialize(tasks, _jsonOptions));

        string statusMsg = task.IsCompleted ? "Tamamlandı" : "Yeniden Açıldı";
        WriteActivityLog($"Görev {statusMsg}", "CrmTask", id.ToString(), $"Görev durumu değişti: {task.Title}");
        
        WriteNotification("Görev Durumu", $"✅ {task.Title} {statusMsg.ToLower()}.");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Görev Durumu", message = $"✅ {task.Title} {statusMsg.ToLower()}.", time = DateTime.UtcNow });

        return Ok(new { message = $"Görev {statusMsg.ToLower()} olarak işaretlendi!", isCompleted = task.IsCompleted });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var tasks = SafeReadTasks();
        var task = tasks.FirstOrDefault(t => t.Id == id);
        if (task == null) return NotFound(new { message = "Görev bulunamadı!" });

        var deletedTitle = task.Title;
        tasks.Remove(task);

        SafeWriteFile(_filePath, JsonSerializer.Serialize(tasks, _jsonOptions));

        WriteActivityLog("Görev Silindi", "CrmTask", id.ToString(), $"{deletedTitle} sistemden silindi.");
        WriteNotification("Görev Silindi", $"🗑️ Görev silindi: {deletedTitle}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Görev Silindi", message = $"🗑️ Görev silindi: {deletedTitle}", time = DateTime.UtcNow });

        return Ok(new { message = "Görev başarıyla silindi!" });
    }

    // --- Yardımcı Metotlar ---

    private List<CrmTask> GetSeedTasks() => new()
    {
        new CrmTask { Id = Guid.NewGuid(), Title = "Aylık Rapor Dokümantasyonu", Description = "Müşteri analizleri hazırlanacak", DueDate = DateTime.UtcNow.AddDays(2), Priority = TaskPriority.High, IsCompleted = false, CreatedDate = DateTime.UtcNow.AddDays(-1) },
        new CrmTask { Id = Guid.NewGuid(), Title = "Demo Sunumu", Description = "Yılmaz A.Ş. için hazırlık", DueDate = DateTime.UtcNow.AddDays(1), Priority = TaskPriority.High, IsCompleted = false, CreatedDate = DateTime.UtcNow.AddDays(-2) },
        new CrmTask { Id = Guid.NewGuid(), Title = "E-posta Kampanyası Taslağı", Description = "Bahar indirimi için HTML şablon", DueDate = DateTime.UtcNow.AddDays(5), Priority = TaskPriority.Medium, IsCompleted = false, CreatedDate = DateTime.UtcNow },
        new CrmTask { Id = Guid.NewGuid(), Title = "Sistem Bakımı", Description = "Sunucu güncellemeleri yapılacak", DueDate = DateTime.UtcNow.AddDays(7), Priority = TaskPriority.Low, IsCompleted = false, CreatedDate = DateTime.UtcNow },
        new CrmTask { Id = Guid.NewGuid(), Title = "Sözleşme Yenileme Araması", Description = "ZK Teknoloji aranacak", DueDate = DateTime.UtcNow.AddDays(-1), Priority = TaskPriority.High, IsCompleted = true, CreatedDate = DateTime.UtcNow.AddDays(-5) }
    };

    private List<CrmTask> SafeReadTasks()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath)) return new List<CrmTask>();
            using var stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var json = reader.ReadToEnd();
            return JsonSerializer.Deserialize<List<CrmTask>>(json, _jsonOptions) ?? new List<CrmTask>();
        }
        catch { return new List<CrmTask>(); }
    }

    private void SafeWriteFile(string path, string content)
    {
        using var stream = new FileStream(path, FileMode.Create, FileAccess.Write, FileShare.ReadWrite);
        using var writer = new StreamWriter(stream, Encoding.UTF8);
        writer.Write(content);
    }

    private static string SafeReadFile(string path)
    {
        if (!System.IO.File.Exists(path)) return "[]";
        using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return reader.ReadToEnd();
    }

    private void WriteActivityLog(string action, string entityName, string entityId, string details)
    {
        try
        {
            var logJson = SafeReadFile(_activityLogPath);
            var logs = JsonSerializer.Deserialize<List<ActivityLog>>(logJson, _jsonOptions) ?? new List<ActivityLog>();
            logs.Add(new ActivityLog { Id = Guid.NewGuid(), Action = action, EntityName = entityName, EntityId = entityId, Details = details, UserId = "Admin", CreatedDate = DateTime.UtcNow });
            SafeWriteFile(_activityLogPath, JsonSerializer.Serialize(logs, _jsonOptions));
        }
        catch { }
    }

    private void WriteNotification(string title, string message)
    {
        try
        {
            var json = SafeReadFile(_notificationsPath);
            var notifications = JsonSerializer.Deserialize<List<Notification>>(json, _jsonOptions) ?? new List<Notification>();
            notifications.Add(new Notification { Id = Guid.NewGuid(), UserId = "Admin", Title = title, Message = message, IsRead = false, CreatedDate = DateTime.UtcNow });
            SafeWriteFile(_notificationsPath, JsonSerializer.Serialize(notifications, _jsonOptions));
        }
        catch { }
    }
}
