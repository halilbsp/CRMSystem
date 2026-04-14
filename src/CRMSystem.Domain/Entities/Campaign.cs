using System;
using CRMSystem.Domain.Common;
using CRMSystem.Domain.Enums;

namespace CRMSystem.Domain.Entities;

public class Campaign : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public CampaignType Type { get; set; }
    public CampaignStatus Status { get; set; }
    public decimal Budget { get; set; }
    public decimal Spent { get; set; }
    public string TargetAudience { get; set; } = string.Empty;
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
}
