using Microsoft.AspNetCore.SignalR;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Notifications;
using RestaurantOrderCoordination.Application.Services;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Tests;

public sealed class NotificationServiceTests
{
    [Fact]
    public async Task PublishOrderUpdatedAsync_SendsUpdateToOrderAndStaffGroups()
    {
        var hubContext = new RecordingHubContext();
        var service = new NotificationService(hubContext);

        await service.PublishOrderUpdatedAsync(42, OrderStatus.Pending, 18.5);

        Assert.Equal(2, hubContext.Clients.Calls.Count);
        var orderCall = Assert.Single(hubContext.Clients.Calls, call => call.Target == "Group:order:42");
        Assert.Equal("OrderStatusChanged", orderCall.Method);
        var orderUpdate = Assert.IsType<OrderStatusChangedEvent>(Assert.Single(orderCall.Arguments));
        Assert.Equal(42, orderUpdate.OrderId);
        Assert.Equal(OrderStatus.Pending, orderUpdate.Status);
        Assert.Equal(18.5, orderUpdate.EstimatedMinutes);
        Assert.NotEqual(default, orderUpdate.ChangedAt);

        var staffCall = Assert.Single(
            hubContext.Clients.Calls,
            call => call.Target == "Groups:Kitchen,Waiters,Managers");
        Assert.Equal("OrderStatusChanged", staffCall.Method);
        Assert.Same(orderUpdate, Assert.Single(staffCall.Arguments));
    }

    [Fact]
    public async Task PublishOrderUpdatedAsync_WithoutStatusSendsOrderIdAndTimestamp()
    {
        var hubContext = new RecordingHubContext();
        var service = new NotificationService(hubContext);

        await service.PublishOrderUpdatedAsync(17);

        var call = Assert.Single(hubContext.Clients.Calls, call => call.Target == "Group:order:17");
        var update = Assert.IsType<OrderStatusChangedEvent>(Assert.Single(call.Arguments));

        Assert.Equal(17, update.OrderId);
        Assert.Null(update.Status);
        Assert.Null(update.EstimatedMinutes);
        Assert.NotEqual(default, update.ChangedAt);
    }

    private sealed class RecordingHubContext : IHubContext
    {
        public RecordingHubClients Clients { get; } = new();

        IHubClients IHubContext.Clients => Clients;

        public IGroupManager Groups => throw new NotSupportedException();
    }

    private sealed class RecordingHubClients : IHubClients
    {
        public List<RecordedSend> Calls { get; } = new();

        public IClientProxy All => CreateProxy("All");

        public IClientProxy AllExcept(IReadOnlyList<string> excludedConnectionIds) =>
            CreateProxy($"AllExcept:{string.Join(",", excludedConnectionIds)}");

        public IClientProxy Client(string connectionId) => CreateProxy($"Client:{connectionId}");

        public IClientProxy Clients(IReadOnlyList<string> connectionIds) =>
            CreateProxy($"Clients:{string.Join(",", connectionIds)}");

        public IClientProxy Group(string groupName) => CreateProxy($"Group:{groupName}");

        public IClientProxy GroupExcept(string groupName, IReadOnlyList<string> excludedConnectionIds) =>
            CreateProxy($"GroupExcept:{groupName}:{string.Join(",", excludedConnectionIds)}");

        public IClientProxy Groups(IReadOnlyList<string> groupNames) =>
            CreateProxy($"Groups:{string.Join(",", groupNames)}");

        public IClientProxy User(string userId) => CreateProxy($"User:{userId}");

        public IClientProxy Users(IReadOnlyList<string> userIds) =>
            CreateProxy($"Users:{string.Join(",", userIds)}");

        private IClientProxy CreateProxy(string target) => new RecordingClientProxy(Calls, target);
    }

    private sealed class RecordingClientProxy(List<RecordedSend> calls, string target) : IClientProxy
    {
        public Task SendCoreAsync(
            string method,
            object?[] args,
            CancellationToken cancellationToken = default)
        {
            calls.Add(new RecordedSend(target, method, args, cancellationToken));
            return Task.CompletedTask;
        }
    }

    private sealed record RecordedSend(
        string Target,
        string Method,
        object?[] Arguments,
        CancellationToken CancellationToken);
}
