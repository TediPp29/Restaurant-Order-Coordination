using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IKitchenStateRepository
{
    Task<KitchenState> GetAsync(CancellationToken ct = default);
}
