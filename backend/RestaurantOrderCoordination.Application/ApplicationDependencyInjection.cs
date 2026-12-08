using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Application.Services;

namespace RestaurantOrderCoordination.Application;

public static class ApplicationDependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Прогноза: референтната реализация. Модулът на Човек 4 я заменя с адаптер (виж backend/README.md).
        services.AddSingleton<IPredictionService, ReferencePredictionService>();

        services.AddScoped<IMenuService, MenuService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IKitchenService, KitchenService>();
        services.AddScoped<IOrderService, OrderService>();

        // TryAdd: ако SignalR реализацията на Човек 3 е регистрирана, тя не се презаписва.
        services.TryAddScoped<INotificationService, NullNotificationService>();

        return services;
    }
}
