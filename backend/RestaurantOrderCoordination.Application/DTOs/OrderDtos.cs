using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.DTOs;

public record CreateOrderItemRequest(int DishId, int Quantity);
public record CreateOrderRequest(int? TableNumber, List<CreateOrderItemRequest> Items);
public record UpdateOrderRequest(int? TableNumber, List<CreateOrderItemRequest> Items);
public record ChangeStatusRequest(OrderStatus Status);

public record OrderItemDto(int DishId, string DishName, int Quantity, int PreparationTimeMinutes);

/// <param name="EstimatedMinutes">Вътрешна (дробна) стойност.</param>
/// <param name="EstimatedMinutesDisplay">Закръглена нагоре до цяла минута - това се показва на потребителя.</param>
public record OrderDto(
    int Id,
    int UserId,
    int? TableNumber,
    DateTime CreatedAt,
    OrderStatus Status,
    double? EstimatedMinutes,
    int? EstimatedMinutesDisplay,
    IReadOnlyList<OrderItemDto> Items);
