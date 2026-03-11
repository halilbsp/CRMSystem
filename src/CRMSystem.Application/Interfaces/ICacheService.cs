using System;
using System.Threading.Tasks;

namespace CRMSystem.Application.Interfaces;

/// <summary>
/// Sistem genelinde önbellekleme (Caching) işlemlerini soyutlayan arayüz.
/// </summary>
public interface ICacheService
{
    Task<T?> GetAsync<T>(string key);
    Task SetAsync<T>(string key, T value, TimeSpan? expirationTime = null);
    Task RemoveAsync(string key);
}