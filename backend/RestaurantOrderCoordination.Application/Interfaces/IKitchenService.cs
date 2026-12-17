using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IKitchenService
{
    /// <summary>Q = брой поръчки в Pending/InProgress; L = текущото ниво на натоварване.</summary>
    Task<PredictionContext> GetPredictionContextAsync(CancellationToken ct = default);

    Task<KitchenStateDto> GetStateAsync(CancellationToken ct = default);

    /// <summary>Сменя натоварването (1-3) и преизчислява прогнозите. Само готвач или управител.</summary>
    Task<KitchenStateDto> SetLoadLevelAsync(int loadLevel, Actor actor, CancellationToken ct = default);

    /// <summary>
    /// Преизчислява прогнозата на всички активни поръчки (за всяка Q = броят на ДРУГИТЕ активни поръчки).
    /// Не записва - извикващият прави SaveChanges в същата транзакция. Връща поръчките, чиято прогноза се е променила.
    /// </summary>
    Task<IReadOnlyList<Order>> RecalculateActiveOrdersAsync(CancellationToken ct = default);
}
