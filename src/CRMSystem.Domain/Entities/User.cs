using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace CRMSystem.Domain.Entities; // 🌟 BURASI ÇOK KRİTİK! Context bu adresi arıyor.

public class User
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "Admin";
}