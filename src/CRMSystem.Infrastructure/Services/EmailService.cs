using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace CRMSystem.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly ILogger<EmailService> _logger;

    public EmailService(ILogger<EmailService> logger)
    {
        _logger = logger;
    }

    public Task SendEmailAsync(string to, string subject, string body)
    {
        // Gerçek bir kurumsal projede burada SMTP, SendGrid veya Amazon SES kodları olur.
        // Şimdilik test amaçlı Serilog ile konsola basıyoruz.
        _logger.LogInformation("E-posta Gonderiliyor... Kime: {To}, Konu: {Subject}", to, subject);
        
        return Task.CompletedTask;
    }
}