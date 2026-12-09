namespace RestaurantOrderCoordination.Domain.Models;

/// <summary>
/// Статуси на поръчката (архитектурен проект, т. 5.3).
/// Съответствие с българските имена: Нова = New, Приета = Pending, В подготовка = InProgress,
/// Завършена = Completed, Отказана = Cancelled.
/// Само Pending и InProgress участват в опашката Q.
/// </summary>
public enum OrderStatus
{
    New = 0,
    Pending = 1,
    InProgress = 2,
    Completed = 3,
    Cancelled = 4
}
