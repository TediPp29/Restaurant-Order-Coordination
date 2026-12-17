using System.Security.Claims;
using RestaurantOrderCoordination.Api.Hubs.Authorization;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Tests.Fakes;

namespace RestaurantOrderCoordination.Tests;

public sealed class OrderAccessCheckerTests
{
    private readonly InMemoryStore _store = new();
    private readonly OrderAccessChecker _checker;

    public OrderAccessCheckerTests() =>
        _checker = new OrderAccessChecker(new FakeOrderRepository(_store));

    [Fact]
    public async Task HasAccessAsync_ReturnsFalseForUnauthenticatedUser()
    {
        var user = new ClaimsPrincipal(new ClaimsIdentity());

        Assert.False(await _checker.HasAccessAsync(user, 42));
        Assert.False(await _checker.HasAccessAsync(null, 42));
    }

    [Theory]
    [InlineData("Chef")]
    [InlineData("Waiter")]
    [InlineData("Manager")]
    public async Task HasAccessAsync_AllowsStaffRolesForAnyOrder(string role)
    {
        var user = CreateUser(new Claim(ClaimTypes.Role, role));

        Assert.True(await _checker.HasAccessAsync(user, 42));
    }

    [Fact]
    public async Task HasAccessAsync_AllowsCustomerWhoOwnsOrder()
    {
        _store.Orders.Add(new Order { Id = 42, UserId = 7 });
        var user = CreateUser(
            new Claim(ClaimTypes.NameIdentifier, "7"),
            new Claim(ClaimTypes.Role, "Customer"));

        Assert.True(await _checker.HasAccessAsync(user, 42));
    }

    [Fact]
    public async Task HasAccessAsync_DeniesCustomerWhoDoesNotOwnOrderEvenWithOrderAccessClaim()
    {
        _store.Orders.Add(new Order { Id = 42, UserId = 7 });
        var user = CreateUser(
            new Claim(ClaimTypes.NameIdentifier, "8"),
            new Claim(ClaimTypes.Role, "Customer"),
            new Claim("order_access", "42"));

        Assert.False(await _checker.HasAccessAsync(user, 42));
    }

    [Fact]
    public async Task HasAccessAsync_DeniesWhenOrderDoesNotExist()
    {
        var user = CreateUser(new Claim(ClaimTypes.NameIdentifier, "7"));

        Assert.False(await _checker.HasAccessAsync(user, 42));
    }

    [Fact]
    public async Task HasAccessAsync_DeniesWhenUserIdClaimIsInvalid()
    {
        _store.Orders.Add(new Order { Id = 42, UserId = 7 });
        var user = CreateUser(new Claim(ClaimTypes.NameIdentifier, "not-a-user-id"));

        Assert.False(await _checker.HasAccessAsync(user, 42));
    }

    private static ClaimsPrincipal CreateUser(params Claim[] claims) =>
        new(new ClaimsIdentity(claims, "test"));
}
