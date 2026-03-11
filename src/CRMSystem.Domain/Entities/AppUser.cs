using CRMSystem.Domain.Common;

namespace CRMSystem.Domain.Entities;

public class AppUser : BaseEntity
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    
    // Giriş yapmak için kullanılacak eşsiz e-posta
    public string Email { get; set; } = string.Empty;
    
    // Gerçek projelerde şifreler her zaman Hash'lenerek (Örn: BCrypt, Argon2) saklanır!
    public string PasswordHash { get; set; } = string.Empty;
    
    // Kullanıcının sistemdeki rolü (Varsayılan olarak User)
    public string Role { get; set; } = Constants.Roles.User;
    
    public bool IsActive { get; set; } = true;
}