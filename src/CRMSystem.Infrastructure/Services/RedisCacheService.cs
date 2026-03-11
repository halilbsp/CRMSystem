using System;
using System.Text.Json;
using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using StackExchange.Redis;

namespace CRMSystem.Infrastructure.Services;

public class RedisCacheService : ICacheService
{
    private readonly IDatabase _database;

    public RedisCacheService(IConnectionMultiplexer redis)
    {
        // Redis bağlantısı üzerinden varsayılan veritabanını alıyoruz
        _database = redis.GetDatabase();
    }

    public async Task<T?> GetAsync<T>(string key)
    {
        var value = await _database.StringGetAsync(key);
        
        if (value.IsNullOrEmpty)
        {
            return default;
        }

        // HATA ÇÖZÜMÜ: RedisValue tipini açıkça ToString() ile string'e çeviriyoruz.
        return JsonSerializer.Deserialize<T>(value.ToString());
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan? expirationTime = null)
    {
        var serializedValue = JsonSerializer.Serialize(value);
        
        // Veriyi belirlediğimiz süre (TTL) boyunca Redis'te tutuyoruz
        await _database.StringSetAsync(key, serializedValue, expirationTime);
    }

    public async Task RemoveAsync(string key)
    {
        await _database.KeyDeleteAsync(key);
    }
}