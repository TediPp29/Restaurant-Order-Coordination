using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Domain.Rules;

/// <summary>
/// Единственото място, което определя жизнения цикъл на поръчката: допустими преходи, кои статуси
/// участват в опашката Q и коя роля коя промяна има право да прави.
/// </summary>
public static class OrderStatusRules
{
    private static readonly Dictionary<OrderStatus, OrderStatus[]> Transitions = new()
    {
        [OrderStatus.New] = [OrderStatus.Pending, OrderStatus.Cancelled],
        [OrderStatus.Pending] = [OrderStatus.InProgress, OrderStatus.Cancelled],
        [OrderStatus.InProgress] = [OrderStatus.Completed, OrderStatus.Cancelled],
        [OrderStatus.Completed] = [],
        [OrderStatus.Cancelled] = []
    };

    public static bool IsValidTransition(OrderStatus from, OrderStatus to) =>
        Transitions.TryGetValue(from, out var allowed) && allowed.Contains(to);

    /// <summary>Одобрено правило: само Pending и InProgress се броят в Q.</summary>
    public static bool CountsInQueue(OrderStatus status) =>
        status == OrderStatus.Pending || status == OrderStatus.InProgress;

    /// <summary>Дали ролята има право да извърши конкретния (допустим) преход.</summary>
    public static bool CanRoleChange(UserRole role, OrderStatus from, OrderStatus to)
    {
        if (!IsValidTransition(from, to)) return false;

        switch (role)
        {
            case UserRole.Manager:
                return true;

            case UserRole.Waiter:
                return (from == OrderStatus.New && to == OrderStatus.Pending)
                    || (to == OrderStatus.Cancelled && (from == OrderStatus.New || from == OrderStatus.Pending));

            case UserRole.Chef:
                return (from == OrderStatus.Pending && to == OrderStatus.InProgress)
                    || (from == OrderStatus.InProgress && to == OrderStatus.Completed);

            case UserRole.Customer:
                return from == OrderStatus.New && to == OrderStatus.Cancelled;

            default:
                return false;
        }
    }

    /// <summary>Служебни роли (достъп до всички поръчки и кухнята).</summary>
    public static bool IsStaff(UserRole role) =>
        role == UserRole.Waiter || role == UserRole.Chef || role == UserRole.Manager;
}
