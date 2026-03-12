using System.Text;
using CRMSystem.Application.Interfaces;
using CRMSystem.Infrastructure.Authentication;
using CRMSystem.Infrastructure.Persistence;
using CRMSystem.Infrastructure.Persistence.Contexts;
using CRMSystem.Infrastructure.Persistence.Repositories;
using CRMSystem.Infrastructure.Services;
using Hangfire;
using Hangfire.Mongo;
using Hangfire.Mongo.Migration.Strategies;
using Hangfire.Mongo.Migration.Strategies.Backup;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using StackExchange.Redis;

namespace CRMSystem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        // 1. MONGODB AYARLARI
        services.Configure<MongoDbSettings>(configuration.GetSection("MongoDbSettings"));

        services.AddSingleton<IMongoClient>(sp =>
        {
            var settings = configuration.GetSection("MongoDbSettings").Get<MongoDbSettings>();
            return new MongoClient(settings!.ConnectionString);
        });

        services.AddScoped(sp =>
        {
            var client = sp.GetRequiredService<IMongoClient>();
            var settings = configuration.GetSection("MongoDbSettings").Get<MongoDbSettings>();
            return client.GetDatabase(settings!.DatabaseName);
        });

        services.AddScoped<ApplicationDbContext>();
        services.AddScoped(typeof(IGenericRepository<>), typeof(MongoRepository<>));

        // 2. JWT AUTHENTICATION AYARLARI
        var jwtSettings = new JwtSettings();
        configuration.Bind("JwtSettings", jwtSettings);
        services.AddSingleton(jwtSettings);

        services.Configure<JwtSettings>(configuration.GetSection("JwtSettings"));
        services.AddScoped<IJwtProvider, JwtProvider>();

        services.AddAuthentication(defaultScheme: JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtSettings.Issuer,
                    ValidAudience = jwtSettings.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Secret))
                };
            });

        // 3. YARDIMCI SERVİSLER (SERVICES)
        services.AddTransient<IEmailService, EmailService>();
        services.AddScoped<IActivityLogService, ActivityLogService>(); // ActivityLog servisi eklendi 🧩

        // 4. REDIS CACHE AYARLARI
        var redisConnectionString = configuration.GetSection("RedisSettings:ConnectionString").Value;
        services.AddSingleton<IConnectionMultiplexer>(sp => ConnectionMultiplexer.Connect(redisConnectionString!));
        services.AddScoped<ICacheService, RedisCacheService>();

        // 5. HANGFIRE AYARLARI
        var mongoDbSettings = configuration.GetSection("MongoDbSettings").Get<MongoDbSettings>();
        var migrationOptions = new MongoMigrationOptions
        {
            MigrationStrategy = new MigrateMongoMigrationStrategy(),
            BackupStrategy = new CollectionMongoBackupStrategy()
        };
        var storageOptions = new MongoStorageOptions
        {
            MigrationOptions = migrationOptions,
            Prefix = "hangfire.mongo",
            CheckConnection = true
        };

        services.AddHangfire(config =>
        {
            config.SetDataCompatibilityLevel(CompatibilityLevel.Version_180);
            config.UseSimpleAssemblyNameTypeSerializer();
            config.UseRecommendedSerializerSettings();
            config.UseMongoStorage(mongoDbSettings!.ConnectionString, mongoDbSettings.DatabaseName, storageOptions);
        });

        services.AddHangfireServer();
        services.AddScoped<IBackgroundJobService, HangfireJobService>();

        return services;
    }
}