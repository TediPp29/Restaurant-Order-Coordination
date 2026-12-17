using Microsoft.Extensions.DependencyInjection;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;

namespace RestaurantOrderCoordination.Infrastructure;

public static class InfrastructureDependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        services.AddHttpClient("MealDbClient", client =>
        {
            client.BaseAddress = new Uri("https://www.themealdb.com/api/json/v1/1/");
            client.Timeout = TimeSpan.FromSeconds(10);
        });
        services.AddScoped<IMealDbService, MealDbService>();
        services.AddScoped<IMealDbCatalogService, MealDbCatalogService>();

        return services;
    }
}
