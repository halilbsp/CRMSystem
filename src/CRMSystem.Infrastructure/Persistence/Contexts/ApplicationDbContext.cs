using CRMSystem.Domain.Entities;
using MongoDB.Driver;

namespace CRMSystem.Infrastructure.Persistence.Contexts;

public class ApplicationDbContext
{
    private readonly IMongoDatabase _database;

    public ApplicationDbContext(IMongoDatabase database)
    {
        _database = database;
    }

    // Sistemdeki mevcut tablolarımız
    public IMongoCollection<User> Users => _database.GetCollection<User>("Users");
    
    // 🌟 YENİ EKLENEN: Müşteriler Tablosu!
    public IMongoCollection<Customer> Customers => _database.GetCollection<Customer>("Customers");
}