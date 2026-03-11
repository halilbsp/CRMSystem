using System;

namespace CRMSystem.Application.Interfaces;

public interface IJwtProvider
{
    // Kullanıcıya ait temel bilgileri alıp bir string (Token) döndüreceğiz
    string GenerateToken(Guid userId, string email, string role);
}