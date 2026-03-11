using System;

namespace CRMSystem.Domain.Common;

/// <summary>
/// Sistemdeki tüm veritabanı varlıklarının (Entity) miras alacağı temel soyut sınıftır.
/// Kurumsal loglama, takip (Audit) ve Soft Delete işlemlerini standart hale getirir.
/// </summary>
public abstract class BaseEntity
{
    // MongoDB ve genel kullanım için eşsiz kimlik (GUID)
    public Guid Id { get; protected set; }

    // Takip (Audit) Özellikleri
    public DateTime CreatedAt { get; set; }
    public string? CreatedBy { get; set; } // O anki kullanıcının ID'si veya adı gelecek
    
    public DateTime? LastModifiedAt { get; set; }
    public string? LastModifiedBy { get; set; }

    // Soft Delete (Mantıksal Silme) Özellikleri
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public string? DeletedBy { get; set; }

    // Constructor: Sınıf her ayağa kalktığında otomatik olarak Id ve Tarih atarız
    protected BaseEntity()
    {
        Id = Guid.NewGuid();
        CreatedAt = DateTime.UtcNow; // Kurumsal projelerde her zaman UTC zamanı kullanılır! Local time KULLANILMAZ.
        IsDeleted = false;
    }
}