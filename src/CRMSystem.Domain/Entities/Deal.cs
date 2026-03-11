using System;
using CRMSystem.Domain.Common;
using CRMSystem.Domain.Enums;

namespace CRMSystem.Domain.Entities;

public class Deal : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public Guid CustomerId { get; set; }
    public decimal Value { get; set; }
    public DateTime ExpectedCloseDate { get; set; }
    public DealStage Stage { get; set; } = DealStage.Prospecting;
}