using CRMSystem.Domain.Entities;
using CRMSystem.Infrastructure.Persistence.Contexts;
using MongoDB.Driver;
using System.Threading.Tasks;

namespace CRMSystem.Infrastructure.Persistence;

public static class DataSeeder
{
    // 🌟 Program.cs'nin aradığı tam isim: SeedAsync ve asenkron (Task) yapısı!
    public static async Task SeedAsync(ApplicationDbContext context)
    {
        var userExists = await context.Users.Find(_ => true).AnyAsync();

        if (!userExists)
        {
            var adminUser = new User
            {
                Email = "admin@crm.com",
                PasswordHash = "Admin123!", 
                Role = "Admin"
            };

            await context.Users.InsertOneAsync(adminUser);
        }
    }
}