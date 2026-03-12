using System.Threading.Tasks;

namespace CRMSystem.Application.Interfaces;

/// <summary>
/// Sistemdeki kullanici hareketlerini (Audit Trail) veritabanina kaydetmeyi saglayan servis.
/// </summary>
public interface IActivityLogService
{
    Task LogActivityAsync(string action, string entityName, string entityId, string details = "");
}