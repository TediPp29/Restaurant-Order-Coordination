using Microsoft.AspNetCore.SignalR;

namespace RestaurantOrderCoordination.Api.Hubs;

/// <summary>
/// NotificationService (Application) приема нетипизиран <see cref="IHubContext"/>, а SignalR регистрира само
/// <c>IHubContext&lt;THub&gt;</c>. Този адаптер свързва двете към OrdersHub, без да се променя кодът на Човек 3.
/// </summary>
public sealed class OrdersHubContextAdapter(IHubContext<OrdersHub> inner) : IHubContext
{
    public IHubClients Clients => inner.Clients;

    public IGroupManager Groups => inner.Groups;
}
