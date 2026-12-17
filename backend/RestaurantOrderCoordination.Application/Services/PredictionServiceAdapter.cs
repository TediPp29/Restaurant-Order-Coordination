using RestaurantOrderCoordination.Application.Interfaces;
using PredictionModule;

namespace RestaurantOrderCoordination.Application.Services;

public sealed class PredictionServiceAdapter : IPredictionService
{
    private readonly PredictionModule.PredictionService _prediction = new();

    public double Calculate(
        IReadOnlyList<double> preparationTimesMinutes,
        int waitingOrders,
        int kitchenLoadLevel)
    {
        ArgumentNullException.ThrowIfNull(preparationTimesMinutes);

        var result = _prediction.Predict(new OrderPredictionInput
        {
            PreparationTimesMinutes = preparationTimesMinutes,
            WaitingOrders = waitingOrders,
            KitchenLoadLevel = kitchenLoadLevel
        });

        return result.EstimatedMinutes;
    }
}
