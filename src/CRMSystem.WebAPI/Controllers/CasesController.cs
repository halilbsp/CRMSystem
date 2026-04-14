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
public class CasesController : ControllerBase
{
    private readonly string _filePath = "cases.json";
    private readonly string _activityLogPath = "activities.json";
    private readonly string _notificationsPath = "notifications.json";
    private readonly JsonSerializerOptions _jsonOptions;
    private readonly IHubContext<NotificationHub> _hubContext;

    public CasesController(IHubContext<NotificationHub> hubContext)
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
                var seedData = GetSeedCases();
                SafeWriteFile(_filePath, JsonSerializer.Serialize(seedData, _jsonOptions));
            }
        }
        catch (IOException) { }
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var cases = SafeReadCases();
        return Ok(cases.OrderByDescending(c => c.CreatedDate));
    }

    [HttpGet("{id}")]
    public IActionResult GetById(Guid id)
    {
        var cases = SafeReadCases();
        var supportCase = cases.FirstOrDefault(c => c.Id == id);
        if (supportCase == null) return NotFound(new { message = "Destek talebi bulunamadı!" });
        return Ok(supportCase);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SupportCase supportCase)
    {
        var cases = SafeReadCases();

        supportCase.Id = Guid.NewGuid();
        supportCase.CreatedDate = DateTime.UtcNow;
        if (supportCase.Status == default) supportCase.Status = CaseStatus.Open;
        
        cases.Add(supportCase);
        SafeWriteFile(_filePath, JsonSerializer.Serialize(cases, _jsonOptions));

        WriteActivityLog("Talep Oluşturuldu", "Case", supportCase.Id.ToString(), $"Yeni talep: {supportCase.Title}");
        WriteNotification("Yeni Destek Talebi", $"🎫 Yeni destek talebi geldi: {supportCase.Title} - Müşteri: {supportCase.CustomerName}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Yeni Destek Talebi", message = $"🎫 Yeni destek talebi geldi: {supportCase.Title} - Müşteri: {supportCase.CustomerName}", time = DateTime.UtcNow });

        return Ok(new { message = "Talep başarıyla oluşturuldu!", data = supportCase });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SupportCase updatedCase)
    {
        var cases = SafeReadCases();
        var index = cases.FindIndex(c => c.Id == id);
        if (index == -1) return NotFound(new { message = "Destek talebi bulunamadı!" });

        var oldStatus = cases[index].Status;

        cases[index].Title = updatedCase.Title;
        cases[index].Description = updatedCase.Description;
        cases[index].CustomerName = updatedCase.CustomerName;
        cases[index].AssignedTo = updatedCase.AssignedTo;
        cases[index].Priority = updatedCase.Priority;
        cases[index].Status = updatedCase.Status;
        cases[index].LastModifiedAt = DateTime.UtcNow;

        if (updatedCase.Status == CaseStatus.Resolved || updatedCase.Status == CaseStatus.Closed)
        {
            if (cases[index].ResolvedDate == null)
            {
                cases[index].ResolvedDate = DateTime.UtcNow;
            }
        }
        else
        {
            cases[index].ResolvedDate = null;
        }

        SafeWriteFile(_filePath, JsonSerializer.Serialize(cases, _jsonOptions));

        if (oldStatus != updatedCase.Status)
        {
            WriteActivityLog($"Talep Durumu: {updatedCase.Status}", "Case", id.ToString(), $"Talep durumu güncellendi: {updatedCase.Title}");
            WriteNotification("Talep Durumu", $"🎫 {updatedCase.Title}: {oldStatus} → {updatedCase.Status}");
            await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Talep Durumu", message = $"🎫 {updatedCase.Title}: {oldStatus} → {updatedCase.Status}", time = DateTime.UtcNow });
        }
        else
        {
            WriteActivityLog("Talep Güncellendi", "Case", id.ToString(), $"{updatedCase.Title} detayları güncellendi.");
        }

        return Ok(new { message = "Destek talebi başarıyla güncellendi!", data = cases[index] });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var cases = SafeReadCases();
        var supportCase = cases.FirstOrDefault(c => c.Id == id);
        if (supportCase == null) return NotFound(new { message = "Destek talebi bulunamadı!" });

        var title = supportCase.Title;
        cases.Remove(supportCase);

        SafeWriteFile(_filePath, JsonSerializer.Serialize(cases, _jsonOptions));

        WriteActivityLog("Talep Silindi", "Case", id.ToString(), $"{title} silindi.");
        // WriteNotification("Talep Silindi", $"🗑️ Destek talebi silindi: {title}");
        // await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Talep Silindi", message = $"🗑️ Destek talebi silindi: {title}", time = DateTime.UtcNow });

        return Ok(new { message = "Destek talebi silindi!" });
    }

    [HttpGet("stats")]
    public IActionResult GetStats()
    {
        var cases = SafeReadCases();
        
        return Ok(new
        {
            totalCases = cases.Count,
            openCases = cases.Count(c => c.Status == CaseStatus.Open),
            inProgressCases = cases.Count(c => c.Status == CaseStatus.InProgress),
            resolvedCases = cases.Count(c => c.Status == CaseStatus.Resolved || c.Status == CaseStatus.Closed),
            highCritical = cases.Count(c => c.Priority == CasePriority.High || c.Priority == CasePriority.Critical)
        });
    }

    // --- Yardımcı Metotlar ---

    private List<SupportCase> GetSeedCases() => new()
    {
        new SupportCase { Id = Guid.NewGuid(), Title = "Sistem Bağlantı Hatası", Description = "Kullanıcılar sisteme giriş yapamıyor.", CustomerName = "Acme Corp", AssignedTo = "Teknik Destek A", Status = CaseStatus.Open, Priority = CasePriority.Critical, CreatedDate = DateTime.UtcNow.AddHours(-2) },
        new SupportCase { Id = Guid.NewGuid(), Title = "Fatura Yanlış Kesildi", Description = "Aylık faturada hesaplama hatası var.", CustomerName = "Global Endüstri", AssignedTo = "Muhasebe", Status = CaseStatus.InProgress, Priority = CasePriority.High, CreatedDate = DateTime.UtcNow.AddDays(-1) },
        new SupportCase { Id = Guid.NewGuid(), Title = "Hesap Yükseltme Talebi", Description = "Müşteri Enterprise pakete geçmek istiyor.", CustomerName = "Stark Industries", AssignedTo = "Satış", Status = CaseStatus.Resolved, Priority = CasePriority.Medium, CreatedDate = DateTime.UtcNow.AddDays(-3), ResolvedDate = DateTime.UtcNow.AddDays(-1) },
        new SupportCase { Id = Guid.NewGuid(), Title = "Parola Sıfırlama E-postası Ulaşmıyor", Description = "Spam klasörüne dahi düşmüyor.", CustomerName = "Bireysel Kullanıcı", AssignedTo = "Teknik Destek B", Status = CaseStatus.Open, Priority = CasePriority.Low, CreatedDate = DateTime.UtcNow.AddHours(-5) }
    };

    private List<SupportCase> SafeReadCases()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath)) return new List<SupportCase>();
            using var stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var json = reader.ReadToEnd();
            return JsonSerializer.Deserialize<List<SupportCase>>(json, _jsonOptions) ?? new List<SupportCase>();
        }
        catch { return new List<SupportCase>(); }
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
