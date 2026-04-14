using System;
using CRMSystem.Domain.Common;
using CRMSystem.Domain.Enums;

namespace CRMSystem.Domain.Entities;

public class SupportCase : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string AssignedTo { get; set; } = string.Empty;
    
    public CaseStatus Status { get; set; } = CaseStatus.Open;
    public CasePriority Priority { get; set; } = CasePriority.Medium;
    
    public DateTime? ResolvedDate { get; set; }
}
