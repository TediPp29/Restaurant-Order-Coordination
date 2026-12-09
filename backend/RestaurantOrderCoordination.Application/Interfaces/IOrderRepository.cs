using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IOrderRepository
{
    Task AddAsync(Order order, CancellationToken ct = default);

    /// <summary>Поръчката с позициите ѝ (проследявана за промяна).</summary>
    Task<Order?> GetByIdAsync(int id, CancellationToken ct = default);

    Task<List<Order>> ListAsync(OrderStatus? status, int? userId, CancellationToken ct = default);

    /// <summary>Поръчки в Pending/InProgress с позициите им (проследявани).</summary>
    Task<List<Order>> GetActiveAsync(CancellationToken ct = default);

    Task<int> CountActiveAsync(CancellationToken ct = default);
}
