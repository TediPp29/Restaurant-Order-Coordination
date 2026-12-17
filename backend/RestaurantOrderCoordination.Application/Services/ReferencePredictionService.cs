using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Application.Services;

public class ReferencePredictionService : IPredictionService
{
    private readonly PredictionServiceAdapter _adapter = new();

    public double Calculate(
        IReadOnlyList<double> preparationTimesMinutes,
        int waitingOrders,
        int kitchenLoadLevel) =>
        _adapter.Calculate(preparationTimesMinutes, waitingOrders, kitchenLoadLevel);
}
