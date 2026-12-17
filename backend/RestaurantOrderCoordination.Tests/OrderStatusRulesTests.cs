using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Domain.Rules;

namespace RestaurantOrderCoordination.Tests;

public class OrderStatusRulesTests
{
    [Theory]
    [InlineData(OrderStatus.New, OrderStatus.Pending, true)]
    [InlineData(OrderStatus.New, OrderStatus.Cancelled, true)]
    [InlineData(OrderStatus.Pending, OrderStatus.InProgress, true)]
    [InlineData(OrderStatus.Pending, OrderStatus.Cancelled, true)]
    [InlineData(OrderStatus.InProgress, OrderStatus.Completed, true)]
    [InlineData(OrderStatus.InProgress, OrderStatus.Cancelled, true)]
    [InlineData(OrderStatus.New, OrderStatus.InProgress, false)]
    [InlineData(OrderStatus.New, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Pending, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.InProgress, OrderStatus.Pending, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Pending, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Cancelled, false)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.Pending, false)]
    [InlineData(OrderStatus.Pending, OrderStatus.Pending, false)]
    public void IsValidTransition_FollowsLifecycle(OrderStatus from, OrderStatus to, bool expected) =>
        Assert.Equal(expected, OrderStatusRules.IsValidTransition(from, to));

    [Theory]
    [InlineData(OrderStatus.New, false)]
    [InlineData(OrderStatus.Pending, true)]
    [InlineData(OrderStatus.InProgress, true)]
    [InlineData(OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Cancelled, false)]
    public void CountsInQueue_OnlyPendingAndInProgress(OrderStatus status, bool expected) =>
        Assert.Equal(expected, OrderStatusRules.CountsInQueue(status));

    [Theory]
    // Готвач
    [InlineData(UserRole.Chef, OrderStatus.Pending, OrderStatus.InProgress, true)]
    [InlineData(UserRole.Chef, OrderStatus.InProgress, OrderStatus.Completed, true)]
    [InlineData(UserRole.Chef, OrderStatus.New, OrderStatus.Pending, false)]
    [InlineData(UserRole.Chef, OrderStatus.Pending, OrderStatus.Cancelled, false)]
    // Сервитьор
    [InlineData(UserRole.Waiter, OrderStatus.New, OrderStatus.Pending, true)]
    [InlineData(UserRole.Waiter, OrderStatus.Pending, OrderStatus.Cancelled, true)]
    [InlineData(UserRole.Waiter, OrderStatus.Pending, OrderStatus.InProgress, false)]
    [InlineData(UserRole.Waiter, OrderStatus.InProgress, OrderStatus.Cancelled, false)]
    // Клиент
    [InlineData(UserRole.Customer, OrderStatus.New, OrderStatus.Cancelled, true)]
    [InlineData(UserRole.Customer, OrderStatus.New, OrderStatus.Pending, false)]
    [InlineData(UserRole.Customer, OrderStatus.Pending, OrderStatus.Cancelled, false)]
    // Управител
    [InlineData(UserRole.Manager, OrderStatus.InProgress, OrderStatus.Cancelled, true)]
    [InlineData(UserRole.Manager, OrderStatus.Completed, OrderStatus.Pending, false)]
    public void CanRoleChange_RespectsRolePermissions(UserRole role, OrderStatus from, OrderStatus to, bool expected) =>
        Assert.Equal(expected, OrderStatusRules.CanRoleChange(role, from, to));

    [Theory]
    [InlineData(UserRole.Customer, false)]
    [InlineData(UserRole.Waiter, true)]
    [InlineData(UserRole.Chef, true)]
    [InlineData(UserRole.Manager, true)]
    public void IsStaff_OnlyServiceRoles(UserRole role, bool expected) =>
        Assert.Equal(expected, OrderStatusRules.IsStaff(role));
}
