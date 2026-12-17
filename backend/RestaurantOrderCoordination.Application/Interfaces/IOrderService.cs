using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IOrderService
{
    Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, Actor actor, CancellationToken ct = default);

    /// <summary>Редакция на маса и позиции, докато поръчката е New/Pending (клиент - само собствена New).</summary>
    Task<OrderDto> UpdateOrderAsync(int id, UpdateOrderRequest request, Actor actor, CancellationToken ct = default);

    Task<OrderDto> GetOrderAsync(int id, Actor actor, CancellationToken ct = default);
    Task<IReadOnlyList<OrderDto>> ListOrdersAsync(OrderStatus? status, Actor actor, CancellationToken ct = default);
    Task<IReadOnlyList<OrderDto>> ListMyOrdersAsync(Actor actor, CancellationToken ct = default);
    Task<OrderDto> ChangeStatusAsync(int id, OrderStatus newStatus, Actor actor, CancellationToken ct = default);
}
