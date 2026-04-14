using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class SearchController : ControllerBase
{
    // JSON dosyalarımızın yolu (WebAPI ana dizininde olduklarını varsayıyoruz)
    private readonly string _customersPath = Path.Combine(Directory.GetCurrentDirectory(), "customers.json");
    private readonly string _dealsPath = Path.Combine(Directory.GetCurrentDirectory(), "deals.json");

    [HttpGet]
    public IActionResult Search([FromQuery] string q)
    {
        // 1. Eğer arama kutusu boşsa direkt boş liste dön
        if (string.IsNullOrWhiteSpace(q))
            return Ok(new List<SearchResultDto>());

        // Büyük/küçük harf duyarlılığını kaldırmak için aranan kelimeyi küçültüyoruz
        var query = q.ToLowerInvariant();
        var results = new List<SearchResultDto>();

        // 2. MÜŞTERİLERİ ARA (customers.json)
        if (System.IO.File.Exists(_customersPath))
        {
            var json = System.IO.File.ReadAllText(_customersPath);
            var customers = JsonSerializer.Deserialize<List<CustomerDto>>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<CustomerDto>();

            var matchedCustomers = customers
                .Where(c => (c.Name != null && c.Name.ToLowerInvariant().Contains(query)) ||
                            (c.Company != null && c.Company.ToLowerInvariant().Contains(query)) ||
                            (c.Email != null && c.Email.ToLowerInvariant().Contains(query)))
                .Select(c => new SearchResultDto
                {
                    Id = c.Id,
                    Type = "Customer",
                    Title = c.Name,
                    Subtitle = c.Company // Alt başlık olarak Şirket adını gösteriyoruz
                });

            results.AddRange(matchedCustomers);
        }

        // 3. FIRSATLARI ARA (deals.json)
        if (System.IO.File.Exists(_dealsPath))
        {
            var json = System.IO.File.ReadAllText(_dealsPath);
            var deals = JsonSerializer.Deserialize<List<DealDto>>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<DealDto>();

            var matchedDeals = deals
                .Where(d => d.Title != null && d.Title.ToLowerInvariant().Contains(query))
                .Select(d => new SearchResultDto
                {
                    Id = d.Id,
                    Type = "Deal",
                    Title = d.Title,
                    Subtitle = $"Değer: {d.Value:N0} ₺" // Alt başlık olarak Fırsatın maddi değerini gösteriyoruz
                });

            results.AddRange(matchedDeals);
        }

        // 4. Sonuçları Angular'a gönder (Hız için en fazla ilk 10 sonucu alıyoruz)
        return Ok(results.Take(10));
    }
}

// ---- DTO (Data Transfer Object) Sınıfları ----

// Angular'ın beklediği Arama Sonucu formatı
public class SearchResultDto
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // "Customer" veya "Deal"
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
}

// JSON'dan okurken kullanacağımız geçici Müşteri Modeli
public class CustomerDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
}

// JSON'dan okurken kullanacağımız geçici Fırsat Modeli
public class DealDto
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public decimal Value { get; set; }
}