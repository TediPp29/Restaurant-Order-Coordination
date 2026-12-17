using Microsoft.Extensions.DependencyInjection;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Application.Notifications;
using RestaurantOrderCoordination.Application.Services;

namespace RestaurantOrderCoordination.Application;

public static class ApplicationDependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton<IPredictionService, PredictionServiceAdapter>();

        services.AddScoped<IMenuService, MenuService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IKitchenService, KitchenService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<INotificationService, NotificationService>();

        return services;
    }
}
