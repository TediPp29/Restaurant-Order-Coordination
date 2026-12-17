using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Application.Services;

/// <summary>
/// Референтна реализация на формулата от арх. проект т. 5.2: T = max(t) × L + 2 × Q.
/// Нужна е, за да работят поръчките и тестовете, докато модулът на Човек 4 не е в solution-а.
/// Когато той е интегриран, регистрацията на IPredictionService се сменя с неговия адаптер
/// (виж backend/README.md) и този клас може да остане само за тестове.
/// Смята се с decimal, за да няма грешки от плаваща запетая при закръглянето.
/// </summary>
public class ReferencePredictionService : IPredictionService
{
    private const decimal QueueMinutesPerOrder = 2m;

    public double Calculate(IReadOnlyList<double> preparationTimesMinutes, int waitingOrders, int kitchenLoadLevel)
    {
        ArgumentNullException.ThrowIfNull(preparationTimesMinutes);

        if (preparationTimesMinutes.Count == 0)
            throw new ArgumentException("Поръчката трябва да съдържа поне едно ястие.", nameof(preparationTimesMinutes));
        if (preparationTimesMinutes.Any(t => !double.IsFinite(t) || t <= 0))
            throw new ArgumentOutOfRangeException(nameof(preparationTimesMinutes), "Всяко време трябва да е крайно число, по-голямо от 0.");
        if (waitingOrders < 0)
            throw new ArgumentOutOfRangeException(nameof(waitingOrders), "Q не може да е отрицателно.");

        decimal multiplier = kitchenLoadLevel switch
        {
            1 => 1.00m,
            2 => 1.20m,
            3 => 1.50m,
            _ => throw new ArgumentOutOfRangeException(nameof(kitchenLoadLevel), "Нивото на натоварване трябва да е 1, 2 или 3.")
        };

        decimal baseTime = (decimal)preparationTimesMinutes.Max();
        decimal estimate = baseTime * multiplier + QueueMinutesPerOrder * waitingOrders;
        return (double)estimate;
    }
}
