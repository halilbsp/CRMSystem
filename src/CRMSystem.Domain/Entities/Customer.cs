using CRMSystem.Domain.Common; // 🌟 EKSİK OLAN KAHRAMAN: BaseEntity'nin adresi!
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace CRMSystem.Domain.Entities;

// 🌟 SİHİRLİ DOKUNUŞ: ': BaseEntity' yazarak artık kurallara uyuyoruz!
public class Customer : BaseEntity
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]

    public string Name { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Status { get; set; } = "Aktif";
    public string Segment { get; set; } = "Bireysel";
     
}