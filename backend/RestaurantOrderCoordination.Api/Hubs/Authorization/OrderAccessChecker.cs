using System.Security.Claims;
using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Api.Hubs.Authorization;

public sealed class OrderAccessChecker : IOrderAccessChecker
{
    private readonly IOrderRepository _orders;

    public OrderAccessChecker(IOrderRepository orders) => _orders = orders;

    public async Task<bool> HasAccessAsync(
        ClaimsPrincipal? user,
        int orderId,
        CancellationToken cancellationToken = default)
    {
        // Denies access if the user isn't authenticated.
        if (user?.Identity?.IsAuthenticated != true)
            return false;

        // An authenticated Chef, Waiter, or Manager is allowed to join any order.
        if (user.IsInRole("Chef") || user.IsInRole("Waiter") || user.IsInRole("Manager"))
            return true;

        // Non-staff users may join only their own order, verified against the persisted owner.
        var userIdValue = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out var userId))
            return false;

        var order = await _orders.GetByIdAsync(orderId, cancellationToken);
        return order?.UserId == userId;
    }
}
