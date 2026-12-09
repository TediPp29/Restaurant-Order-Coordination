using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Domain.Rules;

namespace RestaurantOrderCoordination.Tests.Fakes;

public class FakeOrderRepository(InMemoryStore store) : IOrderRepository
{
    public Task AddAsync(Order order, CancellationToken ct = default)
    {
        order.Id = store.NextOrderId();
        store.Orders.Add(order);
        return Task.CompletedTask;
    }

    public Task<Order?> GetByIdAsync(int id, CancellationToken ct = default) =>
        Task.FromResult(store.Orders.FirstOrDefault(o => o.Id == id));

    public Task<List<Order>> ListAsync(OrderStatus? status, int? userId, CancellationToken ct = default) =>
        Task.FromResult(store.Orders
            .Where(o => (!status.HasValue || o.Status == status.Value) && (!userId.HasValue || o.UserId == userId.Value))
            .ToList());

    public Task<List<Order>> GetActiveAsync(CancellationToken ct = default) =>
        Task.FromResult(store.Orders.Where(o => OrderStatusRules.CountsInQueue(o.Status)).ToList());

    public Task<int> CountActiveAsync(CancellationToken ct = default) =>
        Task.FromResult(store.Orders.Count(o => OrderStatusRules.CountsInQueue(o.Status)));
}

public class FakeKitchenStateRepository(InMemoryStore store) : IKitchenStateRepository
{
    public Task<KitchenState> GetAsync(CancellationToken ct = default) => Task.FromResult(store.Kitchen);
}

/// <summary>Записва извикванията към INotificationService (договорът с SignalR частта на Човек 3).</summary>
public class RecordingNotificationService : INotificationService
{
    public List<int> PublishedIds { get; } = new();
    public List<(int OrderId, OrderStatus Status, double? Estimate)> Details { get; } = new();

    public Task PublishOrderUpdatedAsync(int orderId, CancellationToken cancellationToken = default)
    {
        PublishedIds.Add(orderId);
        return Task.CompletedTask;
    }

    public Task PublishOrderUpdatedAsync(
        int orderId, OrderStatus status, double? estimatedMinutes, CancellationToken cancellationToken = default)
    {
        PublishedIds.Add(orderId);
        Details.Add((orderId, status, estimatedMinutes));
        return Task.CompletedTask;
    }
}

public class ThrowingNotificationService : INotificationService
{
    public Task PublishOrderUpdatedAsync(int orderId, CancellationToken cancellationToken = default) =>
        throw new InvalidOperationException("SignalR не е достъпен.");

    public Task PublishOrderUpdatedAsync(
        int orderId, OrderStatus status, double? estimatedMinutes, CancellationToken cancellationToken = default) =>
        throw new InvalidOperationException("SignalR не е достъпен.");
}
