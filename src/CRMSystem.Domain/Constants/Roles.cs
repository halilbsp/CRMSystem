namespace CRMSystem.Domain.Constants;

/// <summary>
/// Sistemdeki kullanıcı rollerini belirleyen sabitler.
/// [Authorize(Roles = Roles.Admin)] şeklinde kullanılacak.
/// </summary>
public static class Roles
{
    public const string Admin = "Admin";
    public const string Manager = "Manager";
    public const string User = "User";
}