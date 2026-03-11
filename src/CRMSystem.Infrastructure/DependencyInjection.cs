using CRMSystem.Infrastructure.Persistence;
using CRMSystem.Infrastructure.Persistence.Contexts;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MongoDB.Driver;

namespace CRMSystem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        // Options Pattern ile ayarları bağlıyoruz
        services.Configure<MongoDbSettings>(configuration.GetSection("MongoDbSettings"));

        // MongoClient'ı Singleton olarak kaydediyoruz (Best practice)
        services.AddSingleton<IMongoClient>(sp =>
        {
            var settings = configuration.GetSection("MongoDbSettings").Get<MongoDbSettings>();
            return new MongoClient(settings!.ConnectionString);
        });

        // IMongoDatabase'i Scoped olarak kaydediyoruz
        services.AddScoped(sp =>
        {
            var client = sp.GetRequiredService<IMongoClient>();
            var settings = configuration.GetSection("MongoDbSettings").Get<MongoDbSettings>();
            return client.GetDatabase(settings!.DatabaseName);
        });

        // ApplicationDbContext'i Scoped olarak kaydediyoruz
        services.AddScoped<ApplicationDbContext>();

        return services;
    }
}