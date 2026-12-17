using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IDishRepository
{
    Task<List<Dish>> SearchActiveAsync(string? search, CancellationToken ct = default);
    Task<List<Dish>> GetAllAsync(CancellationToken ct = default);
    Task<Dish?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<List<Dish>> GetByIdsAsync(IReadOnlyCollection<int> ids, CancellationToken ct = default);
    Task<Dish?> GetByExternalIdAsync(string externalId, CancellationToken ct = default);
    Task AddAsync(Dish dish, CancellationToken ct = default);
}
