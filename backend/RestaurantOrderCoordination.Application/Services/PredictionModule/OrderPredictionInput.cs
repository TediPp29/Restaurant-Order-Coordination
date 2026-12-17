namespace PredictionModule;

public sealed class OrderPredictionInput
{
    public IReadOnlyList<double> PreparationTimesMinutes { get; init; } = Array.Empty<double>();

    public int WaitingOrders { get; init; }

    public int KitchenLoadLevel { get; init; }
}
