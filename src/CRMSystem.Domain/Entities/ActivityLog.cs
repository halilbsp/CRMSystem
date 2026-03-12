using CRMSystem.Domain.Common;

namespace CRMSystem.Domain.Entities;

public class ActivityLog : BaseEntity
{
    // Yapılan işlem (Örn: "Müşteri Eklendi", "Fırsat Güncellendi")
    public string Action { get; set; } = string.Empty;
    
    // İşlemin yapıldığı tablo/varlık (Örn: "Customer")
    public string EntityName { get; set; } = string.Empty;
    
    // İşlem gören kaydın ID'si
    public string EntityId { get; set; } = string.Empty;
    
    // İşlemi yapan kullanıcının ID'si
    public string UserId { get; set; } = string.Empty;
    
    // İşlemin detayları (Önceki değerler, sonraki değerler vb. JSON olarak tutulabilir)
    public string Details { get; set; } = string.Empty;
}