using CRMSystem.Application;
using CRMSystem.Application.Interfaces;
using CRMSystem.Infrastructure;
using CRMSystem.WebAPI.Middlewares;
using CRMSystem.WebAPI.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Serilog;

// 1. Serilog'u builder aşamasından hemen önce başlatıyoruz (Bootstrap Logger)
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("CRM System API baslatiliyor... 🚀");

    var builder = WebApplication.CreateBuilder(args);

    // 2. Serilog'u Host'a entegre ediyoruz (appsettings.json'dan ayarları okuyacak)
    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext());

    // Add services to the container.
    builder.Services.AddControllers();

    builder.Services.AddHttpContextAccessor();
    builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();

    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen();

    // Clean Architecture: Katmanları DI container'a ekliyoruz 🧩
    builder.Services.AddApplicationServices();
    builder.Services.AddInfrastructureServices(builder.Configuration);

    var app = builder.Build();

    // 3. Exception Middleware'i en üste ekliyoruz ki her hatayı yakalayabilsin! 🛑
    app.UseMiddleware<ExceptionMiddleware>();

    // Configure the HTTP request pipeline.
    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    app.UseHttpsRedirection();

    app.UseAuthentication(); 
    app.UseAuthorization();

    app.MapControllers();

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