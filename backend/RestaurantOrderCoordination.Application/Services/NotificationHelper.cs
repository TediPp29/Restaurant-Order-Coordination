using Microsoft.Extensions.Logging;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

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
