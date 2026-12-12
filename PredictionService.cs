using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Application.Services;

public class ReferencePredictionService : IPredictionService
{
    private const decimal QueueMinutesPerOrder = 2m;

    public double Calculate(
        IReadOnlyList<double> preparationTimesMinutes,
        int waitingOrders,
        int kitchenLoadLevel)
    {
        ArgumentNullException.ThrowIfNull(preparationTimesMinutes);

        if (preparationTimesMinutes.Count == 0)
            throw new ArgumentException("An order must contain at least one dish.", nameof(preparationTimesMinutes));
        if (waitingOrders < 0)
            throw new ArgumentOutOfRangeException(nameof(waitingOrders), "The waiting-order count cannot be negative.");

        decimal multiplier = kitchenLoadLevel switch
        {
            1 => 1.00m,
            2 => 1.20m,
            3 => 1.50m,
            _ => throw new ArgumentOutOfRangeException(
                nameof(kitchenLoadLevel), "Kitchen load level must be 1, 2, or 3.")
        };

        double maximumMinutes = 0;
        for (var index = 0; index < preparationTimesMinutes.Count; index++)
        {
            var minutes = preparationTimesMinutes[index];
            if (!double.IsFinite(minutes) || minutes <= 0)
                throw new ArgumentOutOfRangeException(
                    nameof(preparationTimesMinutes),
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
                nameof(preparationTimesMinutes),
                "The maximum preparation time is outside the supported numeric range.");
        }

        decimal estimate;
        try
        {
            estimate = baseTime * multiplier + QueueMinutesPerOrder * waitingOrders;
        }
        catch (OverflowException)
        {
            throw new ArgumentOutOfRangeException(
                nameof(preparationTimesMinutes),
                "The resulting estimate is outside the supported numeric range.");
        }

        return (double)estimate;
    }
}
