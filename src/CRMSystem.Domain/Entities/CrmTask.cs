using System;
using CRMSystem.Domain.Common;
using CRMSystem.Domain.Enums;

namespace CRMSystem.Domain.Entities;

public class CrmTask : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime DueDate { get; set; }
    public bool IsCompleted { get; set; }
    public TaskPriority Priority { get; set; } = TaskPriority.Medium;
    public Guid? AssignedTo { get; set; }
    public Guid? RelatedDealId { get; set; }
    public Guid? RelatedCustomerId { get; set; }
}