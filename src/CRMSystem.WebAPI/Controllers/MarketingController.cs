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
public class MarketingController : ControllerBase
{
    private readonly string _filePath = "campaigns.json";
    private readonly string _activityLogPath = "activities.json";
    private readonly string _notificationsPath = "notifications.json";
    private readonly JsonSerializerOptions _jsonOptions;
    private readonly IHubContext<NotificationHub> _hubContext;

    public MarketingController(IHubContext<NotificationHub> hubContext)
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
                var seedData = GetSeedCampaigns();
                SafeWriteFile(_filePath, JsonSerializer.Serialize(seedData, _jsonOptions));
            }
        }
        catch (IOException) { }
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var campaigns = SafeReadCampaigns();
        return Ok(campaigns.OrderByDescending(c => c.CreatedDate));
    }

    [HttpGet("{id}")]
    public IActionResult GetById(Guid id)
    {
        var campaigns = SafeReadCampaigns();
        var campaign = campaigns.FirstOrDefault(c => c.Id == id);
        if (campaign == null) return NotFound(new { message = "Kampanya bulunamadı!" });
        return Ok(campaign);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Campaign campaign)
    {
        var campaigns = SafeReadCampaigns();

        campaign.Id = Guid.NewGuid();
        campaign.CreatedDate = DateTime.UtcNow;
        if (campaign.StartDate == default) campaign.StartDate = DateTime.UtcNow;
        
        campaigns.Add(campaign);
        SafeWriteFile(_filePath, JsonSerializer.Serialize(campaigns, _jsonOptions));

        WriteActivityLog("Kampanya Oluşturuldu", "Campaign", campaign.Id.ToString(), $"Yeni {campaign.Type} kampanyası: {campaign.Title}");
        WriteNotification("Yeni Kampanya", $"🚀 Yeni kampanya eklendi: {campaign.Title}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Yeni Kampanya", message = $"🚀 Yeni kampanya eklendi: {campaign.Title}", time = DateTime.UtcNow });

        return Ok(new { message = "Kampanya başarıyla oluşturuldu!", data = campaign });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] Campaign updatedCampaign)
    {
        var campaigns = SafeReadCampaigns();
        var index = campaigns.FindIndex(c => c.Id == id);
        if (index == -1) return NotFound(new { message = "Kampanya bulunamadı!" });

        var oldStatus = campaigns[index].Status;

        campaigns[index].Title = updatedCampaign.Title;
        campaigns[index].Type = updatedCampaign.Type;
        campaigns[index].Status = updatedCampaign.Status;
        campaigns[index].Budget = updatedCampaign.Budget;
        campaigns[index].Spent = updatedCampaign.Spent;
        campaigns[index].TargetAudience = updatedCampaign.TargetAudience;
        campaigns[index].StartDate = updatedCampaign.StartDate;
        campaigns[index].EndDate = updatedCampaign.EndDate;
        campaigns[index].LastModifiedAt = DateTime.UtcNow;

        SafeWriteFile(_filePath, JsonSerializer.Serialize(campaigns, _jsonOptions));

        if (oldStatus != updatedCampaign.Status)
        {
            WriteActivityLog($"Kampanya Durumu: {updatedCampaign.Status}", "Campaign", id.ToString(), $"Kampanya durumu güncellendi: {updatedCampaign.Title}");
            WriteNotification("Kampanya Durumu", $"📣 {updatedCampaign.Title}: {oldStatus} → {updatedCampaign.Status}");
            await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Kampanya Durumu", message = $"📣 {updatedCampaign.Title}: {oldStatus} → {updatedCampaign.Status}", time = DateTime.UtcNow });
        }
        else
        {
            WriteActivityLog("Kampanya Güncellendi", "Campaign", id.ToString(), $"{updatedCampaign.Title} detayları güncellendi.");
        }

        return Ok(new { message = "Kampanya başarıyla güncellendi!" });
    }
    
    [HttpPut("{id}/toggle")]
    public async Task<IActionResult> ToggleStatus(Guid id)
    {
        var campaigns = SafeReadCampaigns();
        var campaign = campaigns.FirstOrDefault(c => c.Id == id);
        if (campaign == null) return NotFound(new { message = "Kampanya bulunamadı!" });

        var oldStatus = campaign.Status;
        campaign.Status = campaign.Status == CampaignStatus.Active ? CampaignStatus.Paused : CampaignStatus.Active;
        campaign.LastModifiedAt = DateTime.UtcNow;

        SafeWriteFile(_filePath, JsonSerializer.Serialize(campaigns, _jsonOptions));

        WriteActivityLog($"Kampanya Durumu: {campaign.Status}", "Campaign", id.ToString(), $"Kampanya durumu güncellendi: {campaign.Title}");
        WriteNotification("Kampanya Durumu", $"📣 {campaign.Title}: {oldStatus} → {campaign.Status}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Kampanya Durumu", message = $"📣 {campaign.Title}: {oldStatus} → {campaign.Status}", time = DateTime.UtcNow });

        return Ok(new { message = "Durum güncellendi!", status = campaign.Status });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var campaigns = SafeReadCampaigns();
        var campaign = campaigns.FirstOrDefault(c => c.Id == id);
        if (campaign == null) return NotFound(new { message = "Kampanya bulunamadı!" });

        var title = campaign.Title;
        campaigns.Remove(campaign);

        SafeWriteFile(_filePath, JsonSerializer.Serialize(campaigns, _jsonOptions));

        WriteActivityLog("Kampanya Silindi", "Campaign", id.ToString(), $"{title} silindi.");
        WriteNotification("Kampanya Silindi", $"🗑️ Kampanya silindi: {title}");
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", new { title = "Kampanya Silindi", message = $"🗑️ Kampanya silindi: {title}", time = DateTime.UtcNow });

        return Ok(new { message = "Kampanya silindi!" });
    }

    [HttpGet("stats")]
    public IActionResult GetStats()
    {
        var campaigns = SafeReadCampaigns();
        
        return Ok(new
        {
            totalCampaigns = campaigns.Count,
            activeCampaigns = campaigns.Count(c => c.Status == CampaignStatus.Active),
            totalBudget = campaigns.Sum(c => c.Budget),
            totalSpent = campaigns.Sum(c => c.Spent)
        });
    }

    // --- Yardımcı Metotlar ---

    private List<Campaign> GetSeedCampaigns() => new()
    {
        new Campaign { Id = Guid.NewGuid(), Title = "Bahar İndirimi 2026", Type = CampaignType.Email, Status = CampaignStatus.Active, Budget = 5000, Spent = 1200, TargetAudience = "Tüm Müşteriler", StartDate = DateTime.UtcNow.AddDays(-2), CreatedDate = DateTime.UtcNow.AddDays(-2) },
        new Campaign { Id = Guid.NewGuid(), Title = "Kurumsal VIP SMS Otomasyonu", Type = CampaignType.SMS, Status = CampaignStatus.Active, Budget = 1500, Spent = 450, TargetAudience = "VIP Segment (Sadece Kurumsal)", StartDate = DateTime.UtcNow.AddDays(-10), CreatedDate = DateTime.UtcNow.AddDays(-15) },
        new Campaign { Id = Guid.NewGuid(), Title = "Instagram Retargeting", Type = CampaignType.Ads, Status = CampaignStatus.Paused, Budget = 10000, Spent = 10000, TargetAudience = "Önceki Ziyaretçiler", StartDate = DateTime.UtcNow.AddDays(-30), EndDate = DateTime.UtcNow.AddDays(-5), CreatedDate = DateTime.UtcNow.AddDays(-40) },
        new Campaign { Id = Guid.NewGuid(), Title = "Aylık Newsletter", Type = CampaignType.Email, Status = CampaignStatus.Draft, Budget = 500, Spent = 0, TargetAudience = "Bülten Aboneleri", CreatedDate = DateTime.UtcNow },
    };

    private List<Campaign> SafeReadCampaigns()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath)) return new List<Campaign>();
            using var stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var json = reader.ReadToEnd();
            return JsonSerializer.Deserialize<List<Campaign>>(json, _jsonOptions) ?? new List<Campaign>();
        }
        catch { return new List<Campaign>(); }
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
