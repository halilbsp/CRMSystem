using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using CRMSystem.Domain.Entities;
using CRMSystem.Infrastructure.Persistence.Contexts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(ApplicationDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto request)
    {
        // 🕵️‍♂️ AJAN LOGLARI: Frontend'den gerçekten ne geliyor ekrana yazdırıyoruz!
        Console.WriteLine("\n🚨 --- GİRİŞ DENEMESİ --- 🚨");
        Console.WriteLine($"Gelen E-posta: '{request.Email}'");
        Console.WriteLine($"Gelen Şifre: '{request.Password}'");

        if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Password))
        {
            Console.WriteLine("❌ HATA: Frontend'den veriler BOŞ geliyor!");
            return Unauthorized(new { message = "Bilgiler eksik!" });
        }

        // 1. Kullanıcıyı MongoDB'den e-posta ile buluyoruz 🕵️‍♂️
        var user = await _context.Users.Find(u => u.Email == request.Email).FirstOrDefaultAsync();
        
        if (user == null) 
        {
            Console.WriteLine("❌ HATA: Bu e-posta veritabanında (MongoDB) yok!");
            return Unauthorized(new { message = "Kullanıcı bulunamadı!" });
        }

        // 2. Gelen şifreyi Hash'leyip veritabanındaki ile karşılaştırıyoruz 🔐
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

        // 3. Şifre doğruysa Giriş Bileti (JWT Token) üretiyoruz 🎟️
        var token = GenerateJwtToken(user.Email, user.Role);
        
        // 4. Frontend'e gönderiyoruz 🚀
        return Ok(new { token = token, email = user.Email, role = user.Role });
    }

    // DataSeeder'da kullandığımız aynı Hash algoritması
    private static string HashPassword(string password)
    {
        using var sha256 = SHA256.Create();
        var bytes = Encoding.UTF8.GetBytes(password);
        var hash = sha256.ComputeHash(bytes);
        return Convert.ToBase64String(hash);
    }

    // JWT Token Üretici Metot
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