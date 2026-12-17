using Microsoft.Extensions.Logging.Abstractions;
using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Application.Services;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Tests.Fakes;

namespace RestaurantOrderCoordination.Tests;

public class OrderServiceTests
{
    private static readonly Actor Waiter = new(1, UserRole.Waiter);
    private static readonly Actor Chef = new(2, UserRole.Chef);
    private static readonly Actor Manager = new(3, UserRole.Manager);
    private static readonly Actor Customer = new(4, UserRole.Customer);
    private static readonly Actor OtherCustomer = new(5, UserRole.Customer);

    private readonly InMemoryStore _store = new();
    private readonly RecordingNotificationService _notifications = new();
    private readonly OrderService _orders;
    private readonly KitchenService _kitchen;

    public OrderServiceTests()
    {
        _store.Dishes.AddRange(new[]
        {
            new Dish { Id = 1, Name = "Салата", PreparationTimeMinutes = 10, IsAvailable = true },
            new Dish { Id = 2, Name = "Мусака", PreparationTimeMinutes = 18, IsAvailable = true },
            new Dish { Id = 3, Name = "Бургер", PreparationTimeMinutes = 12, IsAvailable = true },
            new Dish { Id = 4, Name = "Спрян десерт", PreparationTimeMinutes = 5, IsAvailable = false }
        });

        (_orders, _kitchen) = Build(_notifications);
    }

    private (OrderService Orders, KitchenService Kitchen) Build(INotificationService notifications)
    {
        var orderRepo = new FakeOrderRepository(_store);
        var kitchenRepo = new FakeKitchenStateRepository(_store);
        var uow = new FakeUnitOfWork();
        var prediction = new ReferencePredictionService();

        var kitchen = new KitchenService(
            orderRepo, kitchenRepo, prediction, uow, notifications, NullLogger<KitchenService>.Instance);
        var orders = new OrderService(
            orderRepo, new FakeDishRepository(_store), kitchen, prediction, uow, notifications,
            NullLogger<OrderService>.Instance);
        return (orders, kitchen);
    }

    private static CreateOrderRequest Request(params (int dishId, int qty)[] items) =>
        new(5, items.Select(i => new CreateOrderItemRequest(i.dishId, i.qty)).ToList());

    private static UpdateOrderRequest Update(int? table, params (int dishId, int qty)[] items) =>
        new(table, items.Select(i => new CreateOrderItemRequest(i.dishId, i.qty)).ToList());

    private Task<OrderDto> CreateAs(Actor actor, params (int dishId, int qty)[] items) =>
        _orders.CreateOrderAsync(Request(items), actor);

    // ---------- Създаване ----------

    [Fact]
    public async Task Create_ByWaiter_IsPending_AndPredictionUsesServerData()
    {
        var order = await CreateAs(Waiter, (1, 1));

        Assert.Equal(OrderStatus.Pending, order.Status);
        Assert.Equal(10.0, order.EstimatedMinutes); // Q = 0, L = 1
        Assert.Equal(10, order.EstimatedMinutesDisplay);
        Assert.Equal("Салата", Assert.Single(order.Items).DishName);
    }

    [Fact]
    public async Task Create_ByCustomer_IsNew_AndNotCountedInQueue()
    {
        var order = await CreateAs(Customer, (1, 1));

        Assert.Equal(OrderStatus.New, order.Status);
        Assert.Equal(0, (await _kitchen.GetStateAsync()).ActiveOrders);
    }

    [Fact]
    public async Task Create_MatchesArchitectureDocExample_25Point6Minutes()
    {
        // Две вече активни поръчки (Q = 2) и натоварване 2.
        await CreateAs(Waiter, (1, 1));
        await CreateAs(Waiter, (1, 1));
        await _kitchen.SetLoadLevelAsync(2, Manager);

        var order = await CreateAs(Waiter, (1, 1), (2, 1), (3, 1)); // времена 10, 18, 12

        Assert.Equal(25.6, order.EstimatedMinutes!.Value, precision: 10);
        Assert.Equal(26, order.EstimatedMinutesDisplay);
    }

    [Fact]
    public async Task Create_QuantityDoesNotMultiplyPreparationTime()
    {
        var one = await CreateAs(Waiter, (2, 1));
        _store.Orders.Clear();
        var three = await CreateAs(Waiter, (2, 3));

        Assert.Equal(one.EstimatedMinutes, three.EstimatedMinutes);
    }

    [Fact]
    public async Task Create_RecalculatesPredictionsOfExistingActiveOrders()
    {
        var first = await CreateAs(Waiter, (1, 1));
        Assert.Equal(10.0, first.EstimatedMinutes); // сама в опашката

        await CreateAs(Waiter, (1, 1));

        // Вече има 2 активни -> за първата Q = 1 -> 10 + 2 = 12
        var refreshed = await _orders.GetOrderAsync(first.Id, Waiter);
        Assert.Equal(12.0, refreshed.EstimatedMinutes);
    }

    [Fact]
    public async Task Create_PublishesNotificationWithStatusAndEstimate()
    {
        var order = await CreateAs(Waiter, (1, 1));

        Assert.Contains(order.Id, _notifications.PublishedIds);
        var detail = Assert.Single(_notifications.Details, d => d.OrderId == order.Id);
        Assert.Equal(OrderStatus.Pending, detail.Status);
        Assert.Equal(10.0, detail.Estimate);
    }

    [Fact]
    public async Task Create_WhenNotificationFails_OrderIsStillSaved()
    {
        var (orders, _) = Build(new ThrowingNotificationService());

        var order = await orders.CreateOrderAsync(Request((1, 1)), Waiter);

        Assert.Single(_store.Orders);
        Assert.Equal(order.Id, _store.Orders[0].Id);
    }

    [Fact]
    public async Task Create_MergesDuplicateDishes()
    {
        var order = await CreateAs(Waiter, (1, 1), (1, 2));
        Assert.Equal(3, Assert.Single(order.Items).Quantity);
    }

    [Fact]
    public async Task Create_RecordsInitialStatusHistory()
    {
        var order = await CreateAs(Waiter, (1, 1));
        var entity = _store.Orders.Single(o => o.Id == order.Id);

        var history = Assert.Single(entity.StatusHistory);
        Assert.Null(history.OldStatus);
        Assert.Equal(OrderStatus.Pending, history.NewStatus);
        Assert.Equal(Waiter.Id, history.ChangedBy);
    }

    [Fact]
    public async Task Create_EmptyItems_IsRejected() =>
        await Assert.ThrowsAsync<RequestValidationException>(() => _orders.CreateOrderAsync(Request(), Waiter));

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public async Task Create_NonPositiveQuantity_IsRejected(int qty) =>
        await Assert.ThrowsAsync<RequestValidationException>(() => CreateAs(Waiter, (1, qty)));

    [Fact]
    public async Task Create_InvalidTable_IsRejected() =>
        await Assert.ThrowsAsync<RequestValidationException>(() =>
            _orders.CreateOrderAsync(new CreateOrderRequest(0, new List<CreateOrderItemRequest> { new(1, 1) }), Waiter));

    [Fact]
    public async Task Create_UnknownDish_IsRejected() =>
        await Assert.ThrowsAsync<RequestValidationException>(() => CreateAs(Waiter, (999, 1)));

    [Fact]
    public async Task Create_DeactivatedDish_IsRejected() =>
        await Assert.ThrowsAsync<RequestValidationException>(() => CreateAs(Waiter, (4, 1)));

    // ---------- Статуси ----------

    [Fact]
    public async Task ChangeStatus_ChefStartsAndCompletes_RecordsHistory()
    {
        var order = await CreateAs(Waiter, (1, 1));

        var started = await _orders.ChangeStatusAsync(order.Id, OrderStatus.InProgress, Chef);
        Assert.Equal(OrderStatus.InProgress, started.Status);

        var done = await _orders.ChangeStatusAsync(order.Id, OrderStatus.Completed, Chef);
        Assert.Equal(OrderStatus.Completed, done.Status);

        var entity = _store.Orders.Single(o => o.Id == order.Id);
        Assert.Equal(3, entity.StatusHistory.Count); // създаване + 2 промени
    }

    [Fact]
    public async Task ChangeStatus_Completing_RemovesFromQueue_AndLowersOthersPredictions()
    {
        var a = await CreateAs(Waiter, (1, 1));
        var b = await CreateAs(Waiter, (1, 1));
        Assert.Equal(12.0, (await _orders.GetOrderAsync(b.Id, Waiter)).EstimatedMinutes);

        await _orders.ChangeStatusAsync(a.Id, OrderStatus.InProgress, Chef);
        await _orders.ChangeStatusAsync(a.Id, OrderStatus.Completed, Chef);

        Assert.Equal(10.0, (await _orders.GetOrderAsync(b.Id, Waiter)).EstimatedMinutes); // Q = 0 отново
    }

    [Fact]
    public async Task ChangeStatus_WaiterAcceptsCustomerOrder_EntersQueue()
    {
        var order = await CreateAs(Customer, (1, 1));

        var accepted = await _orders.ChangeStatusAsync(order.Id, OrderStatus.Pending, Waiter);

        Assert.Equal(OrderStatus.Pending, accepted.Status);
        Assert.Equal(1, (await _kitchen.GetStateAsync()).ActiveOrders);
    }

    [Fact]
    public async Task ChangeStatus_Cancel_ClearsEstimate()
    {
        var order = await CreateAs(Waiter, (1, 1));
        var cancelled = await _orders.ChangeStatusAsync(order.Id, OrderStatus.Cancelled, Waiter);

        Assert.Null(cancelled.EstimatedMinutes);
        Assert.Equal(0, (await _kitchen.GetStateAsync()).ActiveOrders);
    }

    [Fact]
    public async Task ChangeStatus_InvalidTransition_ThrowsConflict()
    {
        var order = await CreateAs(Waiter, (1, 1));
        await Assert.ThrowsAsync<ConflictException>(() =>
            _orders.ChangeStatusAsync(order.Id, OrderStatus.Completed, Manager)); // Pending -> Completed
    }

    [Fact]
    public async Task ChangeStatus_WaiterCannotStartCooking_ThrowsForbidden_AndDataUnchanged()
    {
        var order = await CreateAs(Waiter, (1, 1));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            _orders.ChangeStatusAsync(order.Id, OrderStatus.InProgress, Waiter));

        Assert.Equal(OrderStatus.Pending, _store.Orders.Single().Status);
    }

    [Fact]
    public async Task ChangeStatus_CustomerCanCancelOwnNewOrder()
    {
        var order = await CreateAs(Customer, (1, 1));
        var cancelled = await _orders.ChangeStatusAsync(order.Id, OrderStatus.Cancelled, Customer);
        Assert.Equal(OrderStatus.Cancelled, cancelled.Status);
    }

    [Fact]
    public async Task ChangeStatus_CustomerCannotTouchSomeoneElsesOrder()
    {
        var order = await CreateAs(Customer, (1, 1));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            _orders.ChangeStatusAsync(order.Id, OrderStatus.Cancelled, OtherCustomer));
    }

    [Fact]
    public async Task ChangeStatus_UnknownOrder_ThrowsNotFound() =>
        await Assert.ThrowsAsync<NotFoundException>(() =>
            _orders.ChangeStatusAsync(999, OrderStatus.Pending, Manager));

    // ---------- Достъп ----------

    [Fact]
    public async Task GetOrder_CustomerSeesOnlyOwn_StaffSeesAll()
    {
        var order = await CreateAs(Customer, (1, 1));

        Assert.Equal(order.Id, (await _orders.GetOrderAsync(order.Id, Customer)).Id);
        await Assert.ThrowsAsync<ForbiddenException>(() => _orders.GetOrderAsync(order.Id, OtherCustomer));
        Assert.Equal(order.Id, (await _orders.GetOrderAsync(order.Id, Chef)).Id);
    }

    [Fact]
    public async Task ListOrders_RequiresStaff_AndFiltersByStatus()
    {
        await CreateAs(Waiter, (1, 1));
        await CreateAs(Customer, (1, 1));

        await Assert.ThrowsAsync<ForbiddenException>(() => _orders.ListOrdersAsync(null, Customer));

        var pending = await _orders.ListOrdersAsync(OrderStatus.Pending, Chef);
        Assert.Single(pending);

        var mine = await _orders.ListMyOrdersAsync(Customer);
        Assert.Single(mine);
    }

    // ---------- Редакция ----------

    [Fact]
    public async Task Update_PendingOrder_ReplacesItems_AndRecalculatesPrediction()
    {
        var order = await CreateAs(Waiter, (1, 1)); // 10 мин
        Assert.Equal(10.0, order.EstimatedMinutes);

        var updated = await _orders.UpdateOrderAsync(order.Id, Update(7, (2, 2)), Waiter); // 18 мин

        Assert.Equal(7, updated.TableNumber);
        Assert.Equal(18.0, updated.EstimatedMinutes);
        var item = Assert.Single(updated.Items);
        Assert.Equal(2, item.DishId);
        Assert.Equal(2, item.Quantity);
    }

    [Fact]
    public async Task Update_InProgressOrder_ThrowsConflict()
    {
        var order = await CreateAs(Waiter, (1, 1));
        await _orders.ChangeStatusAsync(order.Id, OrderStatus.InProgress, Chef);

        await Assert.ThrowsAsync<ConflictException>(() =>
            _orders.UpdateOrderAsync(order.Id, Update(1, (2, 1)), Manager));
    }

    [Fact]
    public async Task Update_ChefIsForbidden()
    {
        var order = await CreateAs(Waiter, (1, 1));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            _orders.UpdateOrderAsync(order.Id, Update(1, (2, 1)), Chef));
    }

    [Fact]
    public async Task Update_Customer_OwnNewOrderAllowed_ButNotAfterAcceptance_OrForeignOrder()
    {
        var order = await CreateAs(Customer, (1, 1));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            _orders.UpdateOrderAsync(order.Id, Update(1, (2, 1)), OtherCustomer));

        var updated = await _orders.UpdateOrderAsync(order.Id, Update(2, (3, 1)), Customer);
        Assert.Equal(3, Assert.Single(updated.Items).DishId);
        Assert.Equal(12.0, updated.EstimatedMinutes); // New: Q = 0, L = 1

        await _orders.ChangeStatusAsync(order.Id, OrderStatus.Pending, Waiter);
        await Assert.ThrowsAsync<ConflictException>(() =>
            _orders.UpdateOrderAsync(order.Id, Update(2, (1, 1)), Customer));
    }

    [Fact]
    public async Task Update_InvalidItems_AreRejected()
    {
        var order = await CreateAs(Waiter, (1, 1));
        await Assert.ThrowsAsync<RequestValidationException>(() =>
            _orders.UpdateOrderAsync(order.Id, Update(1), Waiter));
        await Assert.ThrowsAsync<RequestValidationException>(() =>
            _orders.UpdateOrderAsync(order.Id, Update(1, (4, 1)), Waiter)); // деактивирано ястие
    }

    // ---------- Натоварване ----------

    [Fact]
    public async Task SetLoadLevel_RecalculatesActiveOrders_AndNotifies()
    {
        var order = await CreateAs(Waiter, (2, 1)); // 18 мин, L = 1, Q = 0
        Assert.Equal(18.0, order.EstimatedMinutes);

        var state = await _kitchen.SetLoadLevelAsync(3, Chef); // 18 * 1,5 = 27

        Assert.Equal(3, state.LoadLevel);
        Assert.Equal(27.0, (await _orders.GetOrderAsync(order.Id, Chef)).EstimatedMinutes);
        Assert.Contains(_notifications.Details, d => d.OrderId == order.Id && d.Estimate == 27.0);
    }

    [Fact]
    public async Task SetLoadLevel_WaiterIsForbidden_AndInvalidLevelRejected()
    {
        await Assert.ThrowsAsync<ForbiddenException>(() => _kitchen.SetLoadLevelAsync(2, Waiter));
        await Assert.ThrowsAsync<RequestValidationException>(() => _kitchen.SetLoadLevelAsync(4, Manager));
    }
}
