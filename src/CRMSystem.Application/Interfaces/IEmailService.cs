using System.Threading.Tasks;

namespace CRMSystem.Application.Interfaces;

/// <summary>
/// Dış dünyaya e-posta gönderme işlemlerini soyutlar.
/// </summary>
public interface IEmailService
{
    Task SendEmailAsync(string to, string subject, string body);
}