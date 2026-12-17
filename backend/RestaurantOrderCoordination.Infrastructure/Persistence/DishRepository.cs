using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Infrastructure.Persistence;

public class DishRepository : IDishRepository
{
    private readonly AppDbContext _db;
    public DishRepository(AppDbContext db) => _db = db;

    public Task<List<Dish>> SearchActiveAsync(string? search, CancellationToken ct = default)
    {
        var query = _db.Dishes.AsNoTracking().Where(d => d.IsAvailable);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(d => d.Name.Contains(search));
        return query.OrderBy(d => d.Name).ToListAsync(ct);
    }

    public Task<List<Dish>> GetAllAsync(CancellationToken ct = default) =>
        _db.Dishes.AsNoTracking().OrderBy(d => d.Name).ToListAsync(ct);

    public Task<Dish?> GetByIdAsync(int id, CancellationToken ct = default) =>
        _db.Dishes.FirstOrDefaultAsync(d => d.Id == id, ct);

    public Task<List<Dish>> GetByIdsAsync(IReadOnlyCollection<int> ids, CancellationToken ct = default) =>
        _db.Dishes.Where(d => ids.Contains(d.Id)).ToListAsync(ct);

    public Task<Dish?> GetByExternalIdAsync(string externalId, CancellationToken ct = default) =>
        _db.Dishes.FirstOrDefaultAsync(d => d.ExternalId == externalId, ct);

    public async Task AddAsync(Dish dish, CancellationToken ct = default) =>
        await _db.Dishes.AddAsync(dish, ct);
}
