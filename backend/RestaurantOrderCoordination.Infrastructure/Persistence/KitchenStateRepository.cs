using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Infrastructure.Persistence;

public class KitchenStateRepository : IKitchenStateRepository
{
    private readonly AppDbContext _db;
    public KitchenStateRepository(AppDbContext db) => _db = db;

    public Task<KitchenState> GetAsync(CancellationToken ct = default) =>
        _db.KitchenStates.FirstAsync(k => k.Id == 1, ct);
}
