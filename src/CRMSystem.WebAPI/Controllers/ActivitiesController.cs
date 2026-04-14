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
public class ActivitiesController : ControllerBase
{
    private readonly string _filePath = "activities.json";

    public ActivitiesController()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath))
                System.IO.File.WriteAllText(_filePath, "[]");
        }
        catch (IOException) { }
    }

    /// <summary>
    /// Son aktiviteleri getirir (varsayılan: son 5 log)
    /// </summary>
    [HttpGet("recent")]
    public IActionResult GetRecentActivities([FromQuery] int count = 5)
    {
        var activities = SafeReadActivities();

        var recentActivities = activities
            .OrderByDescending(a => a.CreatedDate)
            .Take(count)
            .Select(a => new
            {
                id = a.Id,
                action = a.Action,
                entityName = a.EntityName,
                entityId = a.EntityId,
                details = a.Details,
                userId = a.UserId,
                createdDate = a.CreatedDate
            })
            .ToList();

        return Ok(recentActivities);
    }

    /// <summary>
    /// Tüm aktivite loglarını getirir
    /// </summary>
    [HttpGet]
    public IActionResult GetAll()
    {
        var activities = SafeReadActivities();
        return Ok(activities.OrderByDescending(a => a.CreatedDate));
    }

    private List<ActivityLog> SafeReadActivities()
    {
        try
        {
            if (!System.IO.File.Exists(_filePath)) return new List<ActivityLog>();
            using var stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var json = reader.ReadToEnd();
            return JsonSerializer.Deserialize<List<ActivityLog>>(json) ?? new List<ActivityLog>();
        }
        catch (Exception)
        {
            return new List<ActivityLog>();
        }
    }
}
