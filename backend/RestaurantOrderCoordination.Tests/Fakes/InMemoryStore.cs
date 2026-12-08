using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Tests.Fakes;

/// <summary>Общо in-memory хранилище, което имитира базата в unit тестовете на услугите.</summary>
public class InMemoryStore
{
    public List<Dish> Dishes { get; } = new();
    public List<Order> Orders { get; } = new();
    public List<User> Users { get; } = new();
    public KitchenState Kitchen { get; } = new() { Id = 1, LoadLevel = 1 };

    private int _nextOrderId = 1;
    public int NextOrderId() => _nextOrderId++;
}
