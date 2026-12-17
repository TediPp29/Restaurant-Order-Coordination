namespace PredictionModule;

public sealed class BaselinePredictionService
{
    public double Predict(OrderPredictionInput input)
    {
        ArgumentNullException.ThrowIfNull(input);
        ArgumentNullException.ThrowIfNull(input.PreparationTimesMinutes);

        if (input.PreparationTimesMinutes.Count == 0)
            throw new ArgumentException("An order must contain at least one dish.", nameof(input));

        for (var index = 0; index < input.PreparationTimesMinutes.Count; index++)
        {
            var minutes = input.PreparationTimesMinutes[index];
            if (!double.IsFinite(minutes) || minutes <= 0)
                throw new ArgumentOutOfRangeException(
                    nameof(input.PreparationTimesMinutes),
                    $"Preparation time at index {index} must be finite and greater than zero.");
        }

        return input.PreparationTimesMinutes.Max();
    }
}
