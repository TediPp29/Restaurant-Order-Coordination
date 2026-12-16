using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IMealDbCatalogService
{
    Task<IReadOnlyList<MealDto>> SearchByNameAsync(string name, CancellationToken ct = default);

    Task<IReadOnlyList<MealDto>> SearchByCategoryAsync(string category, CancellationToken ct = default);

    Task<MealDto?> GetByIdAsync(string id, CancellationToken ct = default);

    Task<DishDto> ImportAsDishAsync(
        string id,
        decimal price,
        int preparationTimeMinutes,
        CancellationToken ct = default);
}
