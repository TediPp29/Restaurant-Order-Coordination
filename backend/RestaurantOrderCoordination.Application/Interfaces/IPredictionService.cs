namespace RestaurantOrderCoordination.Application.Interfaces;

/// <summary>
/// Договор за прогнозния алгоритъм (задача на Човек 4). Формула от арх. проект т. 5.2:
/// T = max(t1..tn) × L + 2 × Q. Стойностите са същите като във входа на неговия модул
/// (времена в минути, брой чакащи поръчки, ниво на натоварване 1-3), за да се свързват директно.
/// </summary>
public interface IPredictionService
{
    /// <returns>Вътрешна прогноза в минути (може да е дробна).</returns>
    double Calculate(IReadOnlyList<double> preparationTimesMinutes, int waitingOrders, int kitchenLoadLevel);
}
