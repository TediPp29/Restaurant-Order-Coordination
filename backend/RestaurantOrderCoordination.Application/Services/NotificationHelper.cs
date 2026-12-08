using Microsoft.Extensions.Logging;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

/// <summary>
/// Празна реализация на INotificationService. Работи, докато не е регистрирана SignalR реализацията
/// на Човек 3 (NotificationService) - така API-то се стартира и без нея.
/// </summary>
public sealed class NullNotificationService : INotificationService
{
    public Task PublishOrderUpdatedAsync(int orderId, CancellationToken cancellationToken = default) =>
        Task.CompletedTask;

    public Task PublishOrderUpdatedAsync(
        int orderId,
        OrderStatus status,
        double? estimatedMinutes,
        CancellationToken cancellationToken = default) =>
        Task.CompletedTask;
}

internal static class NotificationHelper
{
    /// <summary>
    /// Изпраща известие за всяка засегната поръчка СЛЕД успешния запис (арх. проект т. 4.4).
    /// Грешка в известяването не проваля заявката, защото данните вече са записани.
    /// </summary>
    public static async Task PublishAsync(
        INotificationService notifications,
        ILogger logger,
        IEnumerable<Order> orders,
        CancellationToken ct)
    {
        foreach (var order in orders.GroupBy(o => o.Id).Select(g => g.First()))
        {
            try
            {
                await notifications.PublishOrderUpdatedAsync(order.Id, order.Status, order.EstimatedMinutes, ct);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Неуспешно известяване за поръчка {OrderId}.", order.Id);
            }
        }
    }
}
