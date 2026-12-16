using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RestaurantOrderCoordination.Api.Security;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orders;
    public OrdersController(IOrderService orders) => _orders = orders;

    /// <summary>Създаване на поръчка. Времена, Q и L се определят от сървъра.</summary>
    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderRequest request, CancellationToken ct)
    {
        var order = await _orders.CreateOrderAsync(request, User.ToActor(), ct);
        return CreatedAtAction(nameof(GetById), new { id = order.Id }, order);
    }

    /// <summary>Редакция на маса и позиции (New/Pending; клиент - само собствена New).</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<OrderDto>> Update(int id, UpdateOrderRequest request, CancellationToken ct) =>
        Ok(await _orders.UpdateOrderAsync(id, request, User.ToActor(), ct));

    /// <summary>Детайли на поръчка - собственик или служител.</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> GetById(int id, CancellationToken ct) =>
        Ok(await _orders.GetOrderAsync(id, User.ToActor(), ct));

    /// <summary>Списък за служебна обработка, с филтър по статус.</summary>
    [Authorize(Roles = Roles.Staff)]
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> List([FromQuery] OrderStatus? status, CancellationToken ct) =>
        Ok(await _orders.ListOrdersAsync(status, User.ToActor(), ct));

    /// <summary>Поръчките на текущия потребител.</summary>
    [HttpGet("mine")]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> My(CancellationToken ct) =>
        Ok(await _orders.ListMyOrdersAsync(User.ToActor(), ct));

    /// <summary>Промяна на статус. Сървърът проверява допустим преход и правата на ролята.</summary>
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<OrderDto>> ChangeStatus(int id, ChangeStatusRequest request, CancellationToken ct) =>
        Ok(await _orders.ChangeStatusAsync(id, request.Status, User.ToActor(), ct));
}
