using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Infrastructure.Security;

namespace RestaurantOrderCoordination.Infrastructure.Persistence;

/// <summary>
/// Регистрира базата данни (EF Core + SQL Server), repositories, UnitOfWork и хеширането на пароли.
/// Отделен клас, за да не се пипа InfrastructureDependencyInjection (регистрациите на TheMealDB).
/// </summary>
public static class PersistenceDependencyInjection
{
    public static IServiceCollection AddPersistence(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException(
                "Липсва ConnectionStrings:DefaultConnection. Задайте я с 'dotnet user-secrets' или чрез променлива на средата.");

        services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));

        services.AddScoped<IDishRepository, DishRepository>();
        services.AddScoped<IOrderRepository, OrderRepository>();
        services.AddScoped<IKitchenStateRepository, KitchenStateRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();

        return services;
    }
}
