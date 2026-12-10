using Microsoft.AspNetCore.SignalR;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Application.Notifications;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

public sealed class NotificationService(IHubContext hubContext) : INotificationService
{
    public Task PublishOrderUpdatedAsync(int orderId, CancellationToken cancellationToken = default) =>
        PublishAsync(new OrderStatusChangedEvent
        {
            OrderId = orderId,
            ChangedAt = DateTimeOffset.UtcNow
        }, cancellationToken);

    public Task PublishOrderUpdatedAsync(
        int orderId,
        OrderStatus status,
        double? estimatedMinutes,
        CancellationToken cancellationToken = default) =>
        PublishAsync(new OrderStatusChangedEvent
        {
            OrderId = orderId,
            Status = status,
            EstimatedMinutes = estimatedMinutes,
            ChangedAt = DateTimeOffset.UtcNow
        }, cancellationToken);

    // Publishes the order status change to the SignalR hub, 
    // notifying both the specific order group 
    // and ALL staff groups (Kitchen, Waiters, Managers).
    private Task PublishAsync(OrderStatusChangedEvent update, CancellationToken cancellationToken) =>
        Task.WhenAll(
            hubContext.Clients
                .Group(OrdersGroups.Order(update.OrderId))
                .SendAsync("OrderStatusChanged", update, cancellationToken),
            hubContext.Clients
                .Groups([OrdersGroups.Kitchen, OrdersGroups.Waiters, OrdersGroups.Managers])
                .SendAsync("OrderStatusChanged", update, cancellationToken));
}
