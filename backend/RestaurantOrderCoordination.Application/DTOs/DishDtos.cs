namespace RestaurantOrderCoordination.Application.DTOs;

public record DishDto(
    int Id,
    string Name,
    string? Description,
    int PreparationTimeMinutes,
    decimal Price,
    bool IsAvailable,
    string? ImageUrl,
    string? ExternalId);

/// <param name="ExternalId">Id от TheMealDB при импорт; задава се само при създаване.</param>
public record SaveDishRequest(
    string Name,
    string? Description,
    int PreparationTimeMinutes,
    decimal Price,
    bool IsAvailable = true,
    string? ImageUrl = null,
    string? ExternalId = null);
