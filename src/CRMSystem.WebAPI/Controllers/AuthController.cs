using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly IConfiguration _configuration;
    private readonly string _usersFilePath = "users.json";

    public AuthController(IConfiguration configuration)
    {
        _configuration = configuration;

        // Uygulama ilk kez ayağa kalktığında varsayılan admin kullanıcısını oluştur
        if (!System.IO.File.Exists(_usersFilePath))
        {
            var defaultUsers = new List<UserRecord>
            {
                new UserRecord
                {
                    Id = Guid.NewGuid().ToString(),
                    Email = "admin@pulsea.com",
                    PasswordHash = HashPassword("123456"),
                    Role = "Admin"
                }
            };

            var options = new JsonSerializerOptions { WriteIndented = true };
            System.IO.File.WriteAllText(_usersFilePath, JsonSerializer.Serialize(defaultUsers, options));
        }
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginDto request)
    {
        Console.WriteLine("\n🚨 --- GİRİŞ DENEMESİ --- 🚨");
        Console.WriteLine($"Gelen E-posta: '{request.Email}'");
        Console.WriteLine($"Gelen Şifre: '{request.Password}'");

        if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Password))
        {
            Console.WriteLine("❌ HATA: Frontend'den veriler BOŞ geliyor!");
            return Unauthorized(new { message = "Bilgiler eksik!" });
        }

        // 1. Kullanıcıları JSON dosyasından oku
        var json = System.IO.File.ReadAllText(_usersFilePath);
        var users = JsonSerializer.Deserialize<List<UserRecord>>(json) ?? new List<UserRecord>();

        // 2. E-posta ile kullanıcıyı bul
        var user = users.FirstOrDefault(u => u.Email == request.Email);

        if (user == null)
        {
            Console.WriteLine("❌ HATA: Bu e-posta veritabanında yok!");
            return Unauthorized(new { message = "Kullanıcı bulunamadı!" });
        }

        // 3. Gelen şifreyi Hash'leyip karşılaştır
        var incomingHash = HashPassword(request.Password);

        Console.WriteLine($"DB'deki Hash: {user.PasswordHash}");
        Console.WriteLine($"Üretilen Hash: {incomingHash}");

        if (user.PasswordHash != incomingHash)
        {
            Console.WriteLine("❌ HATA: Şifreler eşleşmedi!");
            return Unauthorized(new { message = "Şifre hatalı!" });
        }

        Console.WriteLine("✅ BAŞARILI: Kapılar açılıyor! Token üretiliyor... 🎟️");
        Console.WriteLine("--------------------------\n");

        // 4. JWT Token üret ve gönder
        var token = GenerateJwtToken(user.Email, user.Role);

        return Ok(new { token = token, email = user.Email, role = user.Role });
    }

    // SHA256 ile şifre hashleme
    private static string HashPassword(string password)
    {
        using var sha256 = SHA256.Create();
        var bytes = Encoding.UTF8.GetBytes(password);
        var hash = sha256.ComputeHash(bytes);
        return Convert.ToBase64String(hash);
    }

    // JWT Token üretici
    private string GenerateJwtToken(string email, string role)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secret = jwtSettings["Secret"] ?? "BuCokGizliVeUzunBirSifrelemeAnahtaridir12345!";

        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, email),
            new Claim(JwtRegisteredClaimNames.Email, email),
            new Claim(ClaimTypes.Role, role ?? "Admin"),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: jwtSettings["Issuer"],
            audience: jwtSettings["Audience"],
            claims: claims,
            expires: DateTime.Now.AddMinutes(Convert.ToDouble(jwtSettings["ExpiryMinutes"] ?? "60")),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

// Frontend'den gelen veriyi karşılayacak model
public class LoginDto
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

// JSON dosyasındaki kullanıcı kaydı modeli
public class UserRecord
{
    public string Id { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "Admin";
}