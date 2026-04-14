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

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class DealsController : ControllerBase
{
    private readonly string _filePath = "deals.json";
    private readonly string _activityLogPath = "activities.json";
    private readonly string _notificationsPath = "notifications.json";
    private readonly JsonSerializerOptions _jsonOptions;
    private readonly IHubContext<NotificationHub> _hubContext;

    public DealsController(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
        _jsonOptions = new JsonSerializerOptions
        {
            WriteIndented = true,
            Converters = { new JsonStringEnumConverter() }
        };

        try
        {
            if (!System.IO.File.Exists(_filePath))
            {
                // Başlangıç verileriyle oluştur
                var seedDeals = GetSeedDeals();
                SafeWriteFile(_filePath, JsonSerializer.Serialize(seedDeals, _jsonOptions));
            }
        }
        catch (IOException) { }
    }

    /// <summary>
    /// Tüm fırsatları getirir
    /// </summary>
    [HttpGet]
    public IActionResult GetAll()
    {
        var deals = SafeReadDeals();
        return Ok(deals.OrderByDescending(d => d.CreatedDate));
    }

    /// <summary>
    /// Belirli bir aşamadaki fırsatları getirir
    /// </summary>
    [HttpGet("by-stage/{stage}")]
    public IActionResult GetByStage(string stage)
    {
        var deals = SafeReadDeals();
        if (Enum.TryParse<DealStage>(stage, true, out var dealStage))
        {
            var filtered = deals.Where(d => d.Stage == dealStage).OrderByDescending(d => d.CreatedDate);
            return Ok(filtered);
        }
        return BadRequest(new { message = "Geçersiz aşama adı!" });
    }

    /// <summary>
    /// Yeni fırsat oluşturur
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Deal deal)
    {
        var deals = SafeReadDeals();

        deal.Id = Guid.NewGuid();
        deal.CreatedDate = DateTime.UtcNow;
        deals.Add(deal);

        SafeWriteFile(_filePath, JsonSerializer.Serialize(deals, _jsonOptions));

        WriteActivityLog("Fırsat Oluşturuldu", "Deal", deal.Id.ToString(), $"{deal.Title} - {deal.Value:C0} değerinde yeni fırsat eklendi.");
        WriteNotification("Yeni Fırsat", $"🎯 Yeni fırsat: {deal.Title} ({deal.Value:N0} ₺)");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Yeni Fırsat", message = $"🎯 Yeni fırsat: {deal.Title} ({deal.Value:N0} ₺)", time = DateTime.UtcNow });

        return Ok(new { message = "Fırsat başarıyla oluşturuldu!", data = deal });
    }

    /// <summary>
    /// Fırsat aşamasını günceller (Kanban sürükle-bırak)
    /// </summary>
    [HttpPut("{id}/stage")]
    public async Task<IActionResult> UpdateStage(Guid id, [FromBody] UpdateStageDto dto)
    {
        var deals = SafeReadDeals();
        var deal = deals.FirstOrDefault(d => d.Id == id);
        if (deal == null) return NotFound(new { message = "Fırsat bulunamadı!" });

        if (!Enum.TryParse<DealStage>(dto.Stage, true, out var newStage))
            return BadRequest(new { message = "Geçersiz aşama adı!" });

        var oldStage = deal.Stage;
        deal.Stage = newStage;
        deal.LastModifiedAt = DateTime.UtcNow;

        SafeWriteFile(_filePath, JsonSerializer.Serialize(deals, _jsonOptions));

        var stageNames = GetStageDisplayNames();
        var oldName = stageNames.GetValueOrDefault(oldStage.ToString(), oldStage.ToString());
        var newName = stageNames.GetValueOrDefault(newStage.ToString(), newStage.ToString());

        WriteActivityLog("Fırsat Aşaması Değişti", "Deal", id.ToString(), $"{deal.Title}: {oldName} → {newName}");
        WriteNotification("Fırsat Güncellendi", $"📋 {deal.Title} aşaması: {oldName} → {newName}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Fırsat Güncellendi", message = $"📋 {deal.Title}: {oldName} → {newName}", time = DateTime.UtcNow });

        return Ok(new { message = "Fırsat aşaması güncellendi!" });
    }

    /// <summary>
    /// Fırsatı günceller
    /// </summary>
    [HttpPut("{id}")]
    public IActionResult Update(Guid id, [FromBody] Deal updatedDeal)
    {
        var deals = SafeReadDeals();
        var index = deals.FindIndex(d => d.Id == id);
        if (index == -1) return NotFound(new { message = "Fırsat bulunamadı!" });

        deals[index].Title = updatedDeal.Title;
        deals[index].Value = updatedDeal.Value;
        deals[index].CustomerId = updatedDeal.CustomerId;
        deals[index].ExpectedCloseDate = updatedDeal.ExpectedCloseDate;
        deals[index].LastModifiedAt = DateTime.UtcNow;

        SafeWriteFile(_filePath, JsonSerializer.Serialize(deals, _jsonOptions));

        WriteActivityLog("Fırsat Güncellendi", "Deal", id.ToString(), $"{updatedDeal.Title} bilgileri güncellendi.");

        return Ok(new { message = "Fırsat başarıyla güncellendi!" });
    }

    /// <summary>
    /// Fırsatı siler
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deals = SafeReadDeals();
        var deal = deals.FirstOrDefault(d => d.Id == id);
        if (deal == null) return NotFound(new { message = "Fırsat bulunamadı!" });

        var deletedTitle = deal.Title;
        deals.Remove(deal);

        SafeWriteFile(_filePath, JsonSerializer.Serialize(deals, _jsonOptions));

        WriteActivityLog("Fırsat Silindi", "Deal", id.ToString(), $"{deletedTitle} sistemden kaldırıldı.");
        WriteNotification("Fırsat Silindi", $"🗑️ Fırsat silindi: {deletedTitle}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Fırsat Silindi", message = $"🗑️ Fırsat silindi: {deletedTitle}", time = DateTime.UtcNow });

        return Ok(new { message = "Fırsat başarıyla silindi!" });
    }

    /// <summary>
    /// Kanban paneli için aşama istatistikleri
    /// </summary>
    [HttpGet("stats")]
    public IActionResult GetStats()
    {
        var deals = SafeReadDeals();
        var stageNames = GetStageDisplayNames();

        var stats = Enum.GetValues<DealStage>().Select(s => new
        {
            stage = s.ToString(),
            displayName = stageNames.GetValueOrDefault(s.ToString(), s.ToString()),
            count = deals.Count(d => d.Stage == s),
            totalValue = deals.Where(d => d.Stage == s).Sum(d => d.Value)
        });

        return Ok(new
        {
            totalDeals = deals.Count,
            totalValue = deals.Sum(d => d.Value),
            stages = stats
        });
    }

    // ─────────────────── Yardımcı Metotlar ───────────────────

    private Dictionary<string, string> GetStageDisplayNames() => new()
    {
        { "Prospecting", "İlgilenenler" },
        { "Qualification", "Değerlendirme" },
        { "Proposal", "Teklif" },
        { "Negotiation", "Müzakere" },
        { "ClosedWon", "Kazanılan" },
        { "ClosedLost", "Kaybedilen" }
    };

    private List<Deal> GetSeedDeals() => new()
    {
        new Deal { Id = Guid.NewGuid(), Title = "Yılmaz A.Ş. ERP Projesi", CustomerId = Guid.Parse("3126ca99-a709-431b-992a-8d7e8a81ba95"), Value = 150000, Stage = DealStage.Proposal, ExpectedCloseDate = DateTime.UtcNow.AddDays(30), CreatedDate = DateTime.UtcNow.AddDays(-10) },
        new Deal { Id = Guid.NewGuid(), Title = "Demir Mobilya CRM Entegrasyonu", CustomerId = Guid.Parse("e45d4886-ba1a-43c4-963f-bc1da399e0e9"), Value = 85000, Stage = DealStage.Qualification, ExpectedCloseDate = DateTime.UtcNow.AddDays(45), CreatedDate = DateTime.UtcNow.AddDays(-5) },
        new Deal { Id = Guid.NewGuid(), Title = "ZK Teknoloji Bulut Altyapı", CustomerId = Guid.Parse("756ceacb-fe36-4271-8562-a39a835c7755"), Value = 220000, Stage = DealStage.Negotiation, ExpectedCloseDate = DateTime.UtcNow.AddDays(15), CreatedDate = DateTime.UtcNow.AddDays(-20) },
        new Deal { Id = Guid.NewGuid(), Title = "Global Lojistik Takip Sistemi", CustomerId = Guid.Parse("7ee831a4-5dc9-4932-aa5c-fb1a7948ddfa"), Value = 95000, Stage = DealStage.Prospecting, ExpectedCloseDate = DateTime.UtcNow.AddDays(60), CreatedDate = DateTime.UtcNow.AddDays(-2) },
        new Deal { Id = Guid.NewGuid(), Title = "Schmidt Import Veri Analizi", CustomerId = Guid.Parse("d8dff74d-e120-464c-a370-20d6e436fdba"), Value = 180000, Stage = DealStage.ClosedWon, ExpectedCloseDate = DateTime.UtcNow.AddDays(-5), CreatedDate = DateTime.UtcNow.AddDays(-45) },
        new Deal { Id = Guid.NewGuid(), Title = "Can Market POS Sistemi", CustomerId = Guid.Parse("524f83b5-bcbb-41c2-b412-53ebb67cc921"), Value = 35000, Stage = DealStage.Prospecting, ExpectedCloseDate = DateTime.UtcNow.AddDays(90), CreatedDate = DateTime.UtcNow.AddDays(-1) },
        new Deal { Id = Guid.NewGuid(), Title = "Kılıç Danışmanlık Web Portal", CustomerId = Guid.Parse("b4a41785-872a-48bd-8616-29dadbe45f92"), Value = 45000, Stage = DealStage.ClosedLost, ExpectedCloseDate = DateTime.UtcNow.AddDays(-10), CreatedDate = DateTime.UtcNow.AddDays(-30) },
    };

    private List<Deal> SafeReadDeals()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath)) return new List<Deal>();
            using var stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var json = reader.ReadToEnd();
            return JsonSerializer.Deserialize<List<Deal>>(json, _jsonOptions) ?? new List<Deal>();
        }
        catch { return new List<Deal>(); }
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
            var logs = JsonSerializer.Deserialize<List<ActivityLog>>(logJson) ?? new List<ActivityLog>();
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
            var notifications = JsonSerializer.Deserialize<List<Notification>>(json) ?? new List<Notification>();
            notifications.Add(new Notification { Id = Guid.NewGuid(), UserId = "Admin", Title = title, Message = message, IsRead = false, CreatedDate = DateTime.UtcNow });
            SafeWriteFile(_notificationsPath, JsonSerializer.Serialize(notifications, _jsonOptions));
        }
        catch { }
    }
}

public class UpdateStageDto
{
    public string Stage { get; set; } = string.Empty;
}
