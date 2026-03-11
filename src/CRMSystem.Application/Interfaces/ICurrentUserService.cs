namespace CRMSystem.Application.Interfaces;

/// <summary>
/// Sisteme o an login olmuş (JWT token göndermiş) kullanıcının bilgilerini yakalar.
/// </summary>
public interface ICurrentUserService
{
    string? UserId { get; }
}