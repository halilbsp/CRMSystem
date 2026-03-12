using CRMSystem.Application;
using CRMSystem.Application.Interfaces;
using CRMSystem.Infrastructure;
using CRMSystem.WebAPI.Hubs;
using CRMSystem.WebAPI.Middlewares;
using CRMSystem.WebAPI.Services;
using Hangfire;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Serilog;

// 1. Serilog Bootstrap
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("CRM System API baslatiliyor... 🚀");

    var builder = WebApplication.CreateBuilder(args);

    // 2. Serilog Host Entegrasyonu
    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext());

    // Add services to the container.
    builder.Services.AddControllers();

    // 3. Yardimci Servisler ve SignalR DI Kayitlari 🧩
    builder.Services.AddHttpContextAccessor();
    builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
    builder.Services.AddScoped<INotificationService, SignalRNotificationService>();
    builder.Services.AddSignalR(); 

    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen();

    // Clean Architecture: Katmanları DI container'a ekliyoruz
    builder.Services.AddApplicationServices();
    builder.Services.AddInfrastructureServices(builder.Configuration);

    var app = builder.Build();

    // Exception Middleware
    app.UseMiddleware<ExceptionMiddleware>();

    // Configure the HTTP request pipeline.
    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    app.UseHttpsRedirection();

    // Auth Middleware
    app.UseAuthentication(); 
    app.UseAuthorization();

    // Hangfire Dashboard (Panel) Arayüzü: /hangfire adresinden erisilebilir
    app.UseHangfireDashboard("/hangfire");

    app.MapControllers();
    
    // 4. SignalR Hub Uç Noktasının (Endpoint) Haritalanması 📡
    app.MapHub<NotificationHub>("/hubs/notification");

    app.Run();
}
catch (System.Exception ex)
{
    Log.Fatal(ex, "Uygulama baslatilamadi ve coktu! 💥");
}
finally
{
    Log.CloseAndFlush();
}