using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Infrastructure.Persistence;

/// <summary>
/// Демонстрационни данни. Служебните потребители се създават само ако е зададена парола
/// в конфигурацията (Seed:DemoPassword) - паролата не е в кода.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(
        AppDbContext db, IPasswordHasher hasher, string? demoPassword, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(demoPassword) && !await db.Users.AnyAsync(ct))
        {
            db.Users.AddRange(
                new User { Username = "manager", PasswordHash = hasher.Hash(demoPassword), Role = UserRole.Manager },
                new User { Username = "waiter", PasswordHash = hasher.Hash(demoPassword), Role = UserRole.Waiter },
                new User { Username = "chef", PasswordHash = hasher.Hash(demoPassword), Role = UserRole.Chef },
                new User { Username = "customer", PasswordHash = hasher.Hash(demoPassword), Role = UserRole.Customer });
        }

        if (!await db.Dishes.AnyAsync(ct))
        {
            db.Dishes.AddRange(
                MakeDish("Шопска салата", 5, 6.50m, "Домати, краставици, чушки, лук и сирене."),
                MakeDish("Таратор", 5, 4.50m, "Студена супа от кисело мляко и краставици."),
                MakeDish("Пилешка супа", 12, 5.00m, "Традиционна супа с пилешко месо."),
                MakeDish("Кебапче на скара", 15, 2.00m, "Порция от едно кебапче."),
                MakeDish("Пържола от свинско", 20, 12.50m, "Свинска пържола на скара с гарнитура."),
                MakeDish("Мусака", 25, 9.00m, "Картофи и кайма, запечени със заливка."),
                MakeDish("Спагети Болонезе", 18, 10.50m, "Спагети с месен сос."),
                MakeDish("Пица Маргарита", 15, 11.00m, "Домати, моцарела и босилек."),
                MakeDish("Бургер с телешко", 14, 12.00m, "Телешки бургер с картофи."),
                MakeDish("Палачинки", 10, 6.00m, "С шоколад или сладко."),
                MakeDish("Тирамису", 5, 6.50m, "Италиански десерт."),
                MakeDish("Лимонада", 3, 3.50m, "Домашна лимонада."));
        }

        await db.SaveChangesAsync(ct);
    }

    private static Dish MakeDish(string name, int minutes, decimal price, string description) => new()
    {
        Name = name,
        PreparationTimeMinutes = minutes,
        Price = price,
        Description = description,
        IsAvailable = true
    };
}
