using System.Security.Claims;
using RestaurantOrderCoordination.Api.Hubs.Authorization;

namespace RestaurantOrderCoordination.Tests;

public sealed class OrderAccessCheckerTests
{
    private readonly OrderAccessChecker _checker = new();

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
    public async Task HasAccessAsync_AllowsMatchingOrderAccessClaim()
    {
        var user = CreateUser(new Claim("order_access", "12, 42,99"));

        Assert.True(await _checker.HasAccessAsync(user, 42));
    }

    [Fact]
    public async Task HasAccessAsync_DeniesWhenOrderAccessClaimDoesNotMatch()
    {
        var user = CreateUser(new Claim("order_access", "12,not-an-order,99"));

        Assert.False(await _checker.HasAccessAsync(user, 42));
    }

    private static ClaimsPrincipal CreateUser(params Claim[] claims) =>
        new(new ClaimsIdentity(claims, "test"));
}
