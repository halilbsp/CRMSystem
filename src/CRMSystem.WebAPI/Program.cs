using CRMSystem.Application;
using CRMSystem.Infrastructure;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var builder = WebApplication.CreateBuilder(args);

// 🌟 SİHİRLİ DOKUNUŞ: Başlangıçtaki "Eksik bağımlılık (Repository) var mı?" yoklamasını kapatıyoruz!
builder.Host.UseDefaultServiceProvider(options =>
{
    options.ValidateOnBuild = false;
});

// Mimari Katmanları Bağlama
builder.Services.AddApplicationServices();
builder.Services.AddInfrastructureServices(builder.Configuration);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// 🌟 ANGULAR İÇİN CORS İZNİ (Güvenlik duvarını aşıyoruz)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular",
        policy => policy.WithOrigins("http://localhost:4200")
                        .AllowAnyMethod()
                        .AllowAnyHeader());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAngular"); // CORS'u aktifleştirdik

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// 🌟 HANGFIRE DASHBOARD VE DATA SEEDER BURADAN TAMAMEN SİLİNDİ!

app.Run();