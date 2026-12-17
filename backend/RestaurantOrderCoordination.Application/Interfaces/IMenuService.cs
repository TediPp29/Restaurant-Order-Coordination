using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IMenuService
{
    /// <summary>Само активните ястия (за нови поръчки).</summary>
    Task<IReadOnlyList<DishDto>> GetDishesAsync(string? search, CancellationToken ct = default);

    Task<DishDto> GetDishAsync(int id, bool includeInactive, CancellationToken ct = default);

    /// <summary>Всички ястия, включително деактивираните (администрация).</summary>
    Task<IReadOnlyList<DishDto>> GetAllDishesAsync(CancellationToken ct = default);

    /// <summary>Използва се и от импорта от TheMealDB (Човек 3): задава ExternalId, а времето и цената са наши.</summary>
    Task<DishDto> CreateDishAsync(SaveDishRequest request, CancellationToken ct = default);

    Task<DishDto> UpdateDishAsync(int id, SaveDishRequest request, CancellationToken ct = default);
}
