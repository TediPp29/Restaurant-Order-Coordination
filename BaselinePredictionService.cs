namespace PredictionModule;

public sealed class BaselinePredictionService
{
    public double Predict(OrderPredictionInput input)
    {
        ArgumentNullException.ThrowIfNull(input);

        if (input.PreparationTimesMinutes is null ||
            input.PreparationTimesMinutes.Count == 0)
        {
            throw new ArgumentException(
                "The order should contains one or more meals.",
                nameof(input));
        }

        if (input.PreparationTimesMinutes.Any(t => !double.IsFinite(t) || t <= 0))
        {
            throw new ArgumentException(
                "Preparation time should be valid and positive number.",
                nameof(input));
        }

        return Math.Round(input.PreparationTimesMinutes.Max(), 2);
    }
}
