using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CRMSystem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        // 🌟 MONGODB VE HANGFIRE KODLARINI TAMAMEN SİLDİK! 
        // İleride veritabanına geçtiğimizde burayı tekrar dolduracağız.
        // Şimdilik sistemin API'yi çökertmemesi için burası temiz kalıyor.

        return services;
    }
}