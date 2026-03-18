using System;

namespace CRMSystem.Domain.Common;

public abstract class BaseEntity
{
    public Guid Id { get; set; } 
    public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
    public bool IsDeleted { get; set; } = false;
    public DateTime? LastModifiedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
    
    // 🌟 Repository'nin aradığı o son özellik! (Soru işareti ile boş bırakılabilir yaptık)
    public string? DeletedBy { get; set; } 
}