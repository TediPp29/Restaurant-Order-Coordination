using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

internal static class Mappers
{
    public static DishDto ToDto(this Dish d) =>
        new(d.Id, d.Name, d.Description, d.PreparationTimeMinutes, d.Price, d.IsAvailable, d.ImageUrl, d.ExternalId);

    public static OrderDto ToDto(this Order o) =>
        new(
            o.Id,
            o.UserId,
            o.TableNumber,
            o.CreatedAt,
            o.Status,
            o.EstimatedMinutes,
            o.EstimatedMinutes.HasValue ? EstimateRounding.ToDisplayMinutes(o.EstimatedMinutes.Value) : null,
            o.Items
                .Select(i => new OrderItemDto(i.DishId, i.DishNameSnapshot, i.Quantity, i.PreparationTimeSnapshot))
                .ToList());
}
