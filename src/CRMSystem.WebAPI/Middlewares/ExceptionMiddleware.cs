using System;
using System.Net;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace CRMSystem.WebAPI.Middlewares;

/// <summary>
/// Uygulama genelindeki tüm yakalanmamış hataları (Unhandled Exceptions) 
/// merkezi olarak yakalayan ve loglayan ara katman.
/// </summary>
public class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;

    public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext httpContext)
    {
        try
        {
            // İsteği bir sonraki katmana ilet
            await _next(httpContext);
        }
        catch (Exception ex)
        {
            // Hata çıkarsa yakala ve işle
            _logger.LogError(ex, "Sistemde beklenmeyen bir hata meydana geldi: {Message}", ex.Message);
            await HandleExceptionAsync(httpContext, ex);
        }
    }

    private static Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;

        // Kullanıcıya döneceğimiz standart hata formatı
        var response = new
        {
            StatusCode = context.Response.StatusCode,
            Message = "Sunucu tarafinda beklenmeyen bir hata olustu. Lutfen loglari kontrol edin.",
            Detailed = exception.Message // Sadece Development ortamında açılabilir, prod'da gizlenmelidir.
        };

        var jsonResponse = JsonSerializer.Serialize(response);
        return context.Response.WriteAsync(jsonResponse);
    }
}