using Microsoft.Extensions.Logging;
using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Domain.Rules;

namespace RestaurantOrderCoordination.Application.Services;

public class OrderService : IOrderService
{
    private readonly IOrderRepository _orders;
    private readonly IDishRepository _dishes;
    private readonly IKitchenService _kitchen;
    private readonly IPredictionService _prediction;
    private readonly IUnitOfWork _uow;
    private readonly INotificationService _notifications;
    private readonly ILogger<OrderService> _logger;

    public OrderService(
        IOrderRepository orders,
        IDishRepository dishes,
        IKitchenService kitchen,
        IPredictionService prediction,
        IUnitOfWork uow,
        INotificationService notifications,
        ILogger<OrderService> logger)
    {
        _orders = orders;
        _dishes = dishes;
        _kitchen = kitchen;
        _prediction = prediction;
        _uow = uow;
        _notifications = notifications;
        _logger = logger;
    }

    public async Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, Actor actor, CancellationToken ct = default)
    {
        var items = await BuildItemsAsync(request?.TableNumber, request?.Items, ct);

        var now = DateTime.UtcNow;
        var order = new Order
        {
            UserId = actor.Id,
            TableNumber = request!.TableNumber,
            CreatedAt = now,
            // Клиентската поръчка чака приемане (New); въведената от служител е приета веднага (Pending).
            Status = actor.Role == UserRole.Customer ? OrderStatus.New : OrderStatus.Pending
        };
        foreach (var item in items) order.Items.Add(item);

        order.StatusHistory.Add(new OrderStatusHistory
        {
            OldStatus = null,
            NewStatus = order.Status,
            ChangedAt = now,
            ChangedBy = actor.Id
        });

        IReadOnlyList<Order> changed = new List<Order>();

        // Поръчката, позициите, историята и преизчислените прогнози се записват атомарно.
        await _uow.ExecuteInTransactionAsync(async token =>
        {
            var context = await _kitchen.GetPredictionContextAsync(token);
            order.EstimatedMinutes = _prediction.Calculate(
                order.Items.Select(i => (double)i.PreparationTimeSnapshot).ToList(),
                context.QueueCount,
                context.LoadLevel);

            await _orders.AddAsync(order, token);
            await _uow.SaveChangesAsync(token);

            changed = await _kitchen.RecalculateActiveOrdersAsync(token);
            await _uow.SaveChangesAsync(token);
        }, ct);

        await NotificationHelper.PublishAsync(_notifications, _logger, changed.Append(order), ct);
        return order.ToDto();
    }

    public async Task<OrderDto> UpdateOrderAsync(int id, UpdateOrderRequest request, Actor actor, CancellationToken ct = default)
    {
        var order = await _orders.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Поръчка с Id {id} не е намерена.");

        var isOwnerCustomer = actor.Role == UserRole.Customer && order.UserId == actor.Id;
        var isOrderStaff = actor.Role == UserRole.Waiter || actor.Role == UserRole.Manager;
        if (!isOwnerCustomer && !isOrderStaff)
            throw new ForbiddenException("Нямате право да редактирате тази поръчка.");

        var editable = isOwnerCustomer
            ? order.Status == OrderStatus.New
            : order.Status == OrderStatus.New || order.Status == OrderStatus.Pending;
        if (!editable)
            throw new ConflictException($"Поръчка в статус {order.Status} не може да се редактира.");

        var items = await BuildItemsAsync(request?.TableNumber, request?.Items, ct);
        IReadOnlyList<Order> changed = new List<Order>();

        await _uow.ExecuteInTransactionAsync(async token =>
        {
            order.TableNumber = request!.TableNumber;
            order.Items.Clear(); // премахнатите позиции се изтриват заедно с промяната
            foreach (var item in items) order.Items.Add(item);

            if (order.Status == OrderStatus.New)
            {
                // New не участва в Q, затова прогнозата ѝ се смята спрямо текущата опашка.
                var context = await _kitchen.GetPredictionContextAsync(token);
                order.EstimatedMinutes = _prediction.Calculate(
                    items.Select(i => (double)i.PreparationTimeSnapshot).ToList(),
                    context.QueueCount,
                    context.LoadLevel);
            }

            await _uow.SaveChangesAsync(token);

            // Промяна на състава -> ново максимално време (за поръчка в Pending).
            changed = await _kitchen.RecalculateActiveOrdersAsync(token);
            await _uow.SaveChangesAsync(token);
        }, ct);

        await NotificationHelper.PublishAsync(_notifications, _logger, changed.Append(order), ct);
        return order.ToDto();
    }

    public async Task<OrderDto> GetOrderAsync(int id, Actor actor, CancellationToken ct = default)
    {
        var order = await _orders.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Поръчка с Id {id} не е намерена.");

        if (!OrderStatusRules.IsStaff(actor.Role) && order.UserId != actor.Id)
            throw new ForbiddenException("Нямате достъп до тази поръчка.");

        return order.ToDto();
    }

    public async Task<IReadOnlyList<OrderDto>> ListOrdersAsync(OrderStatus? status, Actor actor, CancellationToken ct = default)
    {
        if (!OrderStatusRules.IsStaff(actor.Role))
            throw new ForbiddenException("Списъкът с всички поръчки е достъпен само за служители.");

        var orders = await _orders.ListAsync(status, null, ct);
        return orders.Select(o => o.ToDto()).ToList();
    }

    public async Task<IReadOnlyList<OrderDto>> ListMyOrdersAsync(Actor actor, CancellationToken ct = default)
    {
        var orders = await _orders.ListAsync(null, actor.Id, ct);
        return orders.Select(o => o.ToDto()).ToList();
    }

    public async Task<OrderDto> ChangeStatusAsync(int id, OrderStatus newStatus, Actor actor, CancellationToken ct = default)
    {
        var order = await _orders.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Поръчка с Id {id} не е намерена.");

        if (actor.Role == UserRole.Customer && order.UserId != actor.Id)
            throw new ForbiddenException("Нямате достъп до тази поръчка.");

        // Първо допустимост на прехода (409), после права на ролята (403).
        if (!OrderStatusRules.IsValidTransition(order.Status, newStatus))
            throw new ConflictException($"Преходът {order.Status} → {newStatus} не е допустим.");
        if (!OrderStatusRules.CanRoleChange(actor.Role, order.Status, newStatus))
            throw new ForbiddenException("Ролята ви няма право да извърши тази промяна на статуса.");

        var oldStatus = order.Status;
        IReadOnlyList<Order> changed = new List<Order>();

        await _uow.ExecuteInTransactionAsync(async token =>
        {
            order.Status = newStatus;
            if (newStatus == OrderStatus.Cancelled)
                order.EstimatedMinutes = null;

            order.StatusHistory.Add(new OrderStatusHistory
            {
                OldStatus = oldStatus,
                NewStatus = newStatus,
                ChangedAt = DateTime.UtcNow,
                ChangedBy = actor.Id
            });
            await _uow.SaveChangesAsync(token);

            // Q се променя, когато поръчка влиза или излиза от Pending/InProgress.
            changed = await _kitchen.RecalculateActiveOrdersAsync(token);
            await _uow.SaveChangesAsync(token);
        }, ct);

        await NotificationHelper.PublishAsync(_notifications, _logger, changed.Append(order), ct);
        return order.ToDto();
    }

    /// <summary>
    /// Валидира входа и изгражда позициите. Имената и времената идват САМО от базата, не от клиента.
    /// Повтарящите се ястия се обединяват в една позиция.
    /// </summary>
    private async Task<List<OrderItem>> BuildItemsAsync(
        int? tableNumber, IReadOnlyList<CreateOrderItemRequest>? requested, CancellationToken ct)
    {
        if (requested is null || requested.Count == 0)
            throw new RequestValidationException("Поръчката трябва да съдържа поне една позиция.");
        if (tableNumber is <= 0)
            throw new RequestValidationException("Номерът на масата трябва да е положително число.");
        if (requested.Any(i => i.Quantity <= 0))
            throw new RequestValidationException("Количествата трябва да са положителни цели числа.");

        var quantities = requested
            .GroupBy(i => i.DishId)
            .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

        var dishes = (await _dishes.GetByIdsAsync(quantities.Keys.ToList(), ct)).ToDictionary(d => d.Id);
        var items = new List<OrderItem>();

        foreach (var (dishId, qty) in quantities)
        {
            if (!dishes.TryGetValue(dishId, out var dish))
                throw new RequestValidationException($"Ястие с Id {dishId} не съществува.");
            if (!dish.IsAvailable)
                throw new RequestValidationException($"Ястието „{dish.Name}“ не е налично.");

            items.Add(new OrderItem
            {
                DishId = dishId,
                Quantity = qty,
                DishNameSnapshot = dish.Name,
                PreparationTimeSnapshot = dish.PreparationTimeMinutes
            });
        }

        return items;
    }
}
