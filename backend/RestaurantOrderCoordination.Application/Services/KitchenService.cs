using Microsoft.Extensions.Logging;
using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

public class KitchenService : IKitchenService
{
    private readonly IOrderRepository _orders;
    private readonly IKitchenStateRepository _state;
    private readonly IPredictionService _prediction;
    private readonly IUnitOfWork _uow;
    private readonly INotificationService _notifications;
    private readonly ILogger<KitchenService> _logger;

    public KitchenService(
        IOrderRepository orders,
        IKitchenStateRepository state,
        IPredictionService prediction,
        IUnitOfWork uow,
        INotificationService notifications,
        ILogger<KitchenService> logger)
    {
        _orders = orders;
        _state = state;
        _prediction = prediction;
        _uow = uow;
        _notifications = notifications;
        _logger = logger;
    }

    public async Task<PredictionContext> GetPredictionContextAsync(CancellationToken ct = default)
    {
        var q = await _orders.CountActiveAsync(ct);
        var state = await _state.GetAsync(ct);
        return new PredictionContext(q, state.LoadLevel);
    }

    public async Task<KitchenStateDto> GetStateAsync(CancellationToken ct = default)
    {
        var state = await _state.GetAsync(ct);
        var active = await _orders.CountActiveAsync(ct);
        return new KitchenStateDto(state.LoadLevel, active, state.UpdatedAt);
    }

    public async Task<KitchenStateDto> SetLoadLevelAsync(int loadLevel, Actor actor, CancellationToken ct = default)
    {
        if (actor.Role != UserRole.Chef && actor.Role != UserRole.Manager)
            throw new ForbiddenException("Само готвач или управител може да променя натоварването.");
        if (loadLevel < 1 || loadLevel > 3)
            throw new RequestValidationException("Нивото на натоварване трябва да е 1, 2 или 3.");

        var state = await _state.GetAsync(ct);
        IReadOnlyList<Order> changed = new List<Order>();

        await _uow.ExecuteInTransactionAsync(async token =>
        {
            state.LoadLevel = loadLevel;
            state.UpdatedAt = DateTime.UtcNow;
            await _uow.SaveChangesAsync(token);

            changed = await RecalculateActiveOrdersAsync(token);
            await _uow.SaveChangesAsync(token);
        }, ct);

        await NotificationHelper.PublishAsync(_notifications, _logger, changed, ct);
        return await GetStateAsync(ct);
    }

    public async Task<IReadOnlyList<Order>> RecalculateActiveOrdersAsync(CancellationToken ct = default)
    {
        var active = await _orders.GetActiveAsync(ct);
        var state = await _state.GetAsync(ct);
        var changed = new List<Order>();

        foreach (var order in active)
        {
            var times = order.Items.Select(i => (double)i.PreparationTimeSnapshot).ToList();
            if (times.Count == 0) continue;

            // Q за конкретна поръчка = броят на ДРУГИТЕ активни поръчки.
            var estimate = _prediction.Calculate(times, active.Count - 1, state.LoadLevel);
            if (order.EstimatedMinutes != estimate)
            {
                order.EstimatedMinutes = estimate;
                changed.Add(order);
            }
        }

        return changed;
    }
}
