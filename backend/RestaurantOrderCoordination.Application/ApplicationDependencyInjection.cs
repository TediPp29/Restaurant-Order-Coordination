using Microsoft.Extensions.DependencyInjection;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Application.Notifications;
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
        services.AddScoped<INotificationService, NotificationService>();

        return services;
    }
}
