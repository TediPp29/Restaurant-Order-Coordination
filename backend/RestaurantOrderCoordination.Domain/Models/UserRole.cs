namespace RestaurantOrderCoordination.Domain.Models;

/// <summary>
/// Роли в системата. Имената са същите като в JWT токена и в SignalR хъба (Chef, Waiter, Manager),
/// затова не бива да се преименуват.
/// </summary>
public enum UserRole
{
    Customer = 0,
    Waiter = 1,
    Chef = 2,
    Manager = 3
}
