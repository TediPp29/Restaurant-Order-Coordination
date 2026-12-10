using System.Security.Claims;
using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Infrastructure.Notifications;

public sealed class OrderAccessChecker : IOrderAccessChecker
{
    public Task<bool> HasAccessAsync(
        ClaimsPrincipal? user,
        int orderId,
        CancellationToken cancellationToken = default)
    {
        //Denies access if the user isn’t authenticated
        if (user?.Identity?.IsAuthenticated != true)
            return Task.FromResult(false);

        // An authenticated Chef, Waiter, or Manager is allowed to join any order
        if (user.IsInRole("Chef") || user.IsInRole("Waiter") || user.IsInRole("Manager"))
            return Task.FromResult(true);

        // Other authenticated users need an order_access claim containing that order ID. 
        // Claim values can be comma-separated, such as 12,42.
        var hasOrderClaim = user.FindAll("order_access")
            .SelectMany(claim => claim.Value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            .Any(value => int.TryParse(value, out var claimedOrderId) && claimedOrderId == orderId);

        return Task.FromResult(hasOrderClaim);
    }
}
