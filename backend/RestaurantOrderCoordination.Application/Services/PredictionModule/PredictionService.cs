namespace PredictionModule;

public sealed class PredictionService
{
    private const decimal QueueMinutesPerOrder = 2m;

    public PredictionResult Predict(OrderPredictionInput input)
    {
        ArgumentNullException.ThrowIfNull(input);

        var times = input.PreparationTimesMinutes;
        ArgumentNullException.ThrowIfNull(times);
        if (times.Count == 0)
            throw new ArgumentException("An order must contain at least one dish.", nameof(input));
        if (input.WaitingOrders < 0)
            throw new ArgumentOutOfRangeException(nameof(input.WaitingOrders), "The waiting-order count cannot be negative.");

        var multiplier = input.KitchenLoadLevel switch
        {
            1 => 1.00m,
            2 => 1.20m,
            3 => 1.50m,
            _ => throw new ArgumentOutOfRangeException(
                nameof(input.KitchenLoadLevel), "Kitchen load level must be 1, 2, or 3.")
        };

        var maximumMinutes = 0d;
        for (var index = 0; index < times.Count; index++)
        {
            var minutes = times[index];
            if (!double.IsFinite(minutes) || minutes <= 0)
                throw new ArgumentOutOfRangeException(
                    nameof(input.PreparationTimesMinutes),
                    $"Preparation time at index {index} must be finite and greater than zero.");

            if (minutes > maximumMinutes)
                maximumMinutes = minutes;
        }

        decimal baseTime;
        try
        {
            baseTime = (decimal)maximumMinutes;
            if (baseTime <= 0)
                throw new OverflowException();
        }
        catch (OverflowException)
        {
            throw new ArgumentOutOfRangeException(
                nameof(input.PreparationTimesMinutes),
                "The maximum preparation time is outside the supported numeric range.");
        }

        decimal estimate;
        decimal queueDelay;
        try
        {
            queueDelay = QueueMinutesPerOrder * input.WaitingOrders;
            estimate = baseTime * multiplier + queueDelay;
        }
        catch (OverflowException)
        {
            throw new ArgumentOutOfRangeException(
                nameof(input), "The resulting estimate is outside the supported numeric range.");
        }

        return new PredictionResult(
            (double)estimate,
            (double)baseTime,
            (double)multiplier,
            (double)queueDelay);
    }
}
