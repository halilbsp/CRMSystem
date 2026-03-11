using System.Reflection;
using CRMSystem.Application.Behaviors;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;

namespace CRMSystem.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        // AutoMapper 13+ güncel sürümleri için konfigürasyon bazlı DI kaydı 🧩
        services.AddAutoMapper(config => config.AddMaps(Assembly.GetExecutingAssembly()));

        // FluentValidation doğrulayıcılarını mevcut Assembly içinden bul ve kaydet
        services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());

        // MediatR'ı kaydet ve Pipeline Behavior'ları ekle
        services.AddMediatR(cfg => 
        {
            cfg.RegisterServicesFromAssembly(Assembly.GetExecutingAssembly());
            
            // ValidationBehavior'ı MediatR pipeline'ına ekliyoruz
            cfg.AddBehavior(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));
        });

        return services;
    }
}