using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Application.Interfaces;
// Defines the methods that the SignalR hub will call on the client to notify about order status changes.
public interface IOrdersClient
{
    Task OrderStatusChanged(OrderStatusChangedEvent update);
}
