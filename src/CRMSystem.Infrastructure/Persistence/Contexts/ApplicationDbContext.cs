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

    public IMongoCollection<Customer> Customers => _database.GetCollection<Customer>("Customers");
    public IMongoCollection<Lead> Leads => _database.GetCollection<Lead>("Leads");
    public IMongoCollection<Deal> Deals => _database.GetCollection<Deal>("Deals");
    public IMongoCollection<CrmTask> Tasks => _database.GetCollection<CrmTask>("Tasks");
    public IMongoCollection<AppUser> Users => _database.GetCollection<AppUser>("Users");
    public IMongoCollection<ActivityLog> ActivityLogs => _database.GetCollection<ActivityLog>("ActivityLogs");
    
    // Bildirimleri tutacağımız koleksiyon
    public IMongoCollection<Notification> Notifications => _database.GetCollection<Notification>("Notifications");
}