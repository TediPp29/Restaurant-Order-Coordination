using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Infrastructure.Persistence;

namespace RestaurantOrderCoordination.Tests;

/// <summary>
/// Проверява конфигурацията на модела БЕЗ да се свързва с база: DbContext се създава, но не се отваря връзка.
/// </summary>
public class AppDbContextModelTests
{
    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=localhost;Database=ModelOnly;Trusted_Connection=True;TrustServerCertificate=True")
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public void Model_ContainsAllEntities()
    {
        using var db = CreateContext();

        foreach (var type in new[]
                 { typeof(User), typeof(Dish), typeof(Order), typeof(OrderItem), typeof(OrderStatusHistory), typeof(KitchenState) })
        {
            Assert.NotNull(db.Model.FindEntityType(type));
        }
    }

    [Fact]
    public void Order_RowVersion_IsConcurrencyToken()
    {
        using var db = CreateContext();
        var property = db.Model.FindEntityType(typeof(Order))!.FindProperty(nameof(Order.RowVersion))!;
        Assert.True(property.IsConcurrencyToken);
    }

    [Fact]
    public void User_Username_HasUniqueIndex()
    {
        using var db = CreateContext();
        var indexes = db.Model.FindEntityType(typeof(User))!.GetIndexes();
        Assert.Contains(indexes, i => i.IsUnique && i.Properties.Count == 1 && i.Properties[0].Name == nameof(User.Username));
    }

    [Fact]
    public void Dish_ExternalId_HasUniqueIndex_SoNoDoubleImport()
    {
        using var db = CreateContext();
        var indexes = db.Model.FindEntityType(typeof(Dish))!.GetIndexes();
        Assert.Contains(indexes, i => i.IsUnique && i.Properties.Count == 1 && i.Properties[0].Name == nameof(Dish.ExternalId));
    }

    [Fact]
    public void OrderItem_ToDish_IsRestrict_SoHistoricalDishesCannotBeDeleted()
    {
        using var db = CreateContext();
        var fk = db.Model.FindEntityType(typeof(OrderItem))!
            .GetForeignKeys()
            .Single(f => f.PrincipalEntityType.ClrType == typeof(Dish));

        Assert.Equal(DeleteBehavior.Restrict, fk.DeleteBehavior);
    }

    [Fact]
    public void OrderItem_ToOrder_IsCascade()
    {
        using var db = CreateContext();
        var fk = db.Model.FindEntityType(typeof(OrderItem))!
            .GetForeignKeys()
            .Single(f => f.PrincipalEntityType.ClrType == typeof(Order));

        Assert.Equal(DeleteBehavior.Cascade, fk.DeleteBehavior);
    }
}
