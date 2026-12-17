using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RestaurantOrderCoordination.Api.Security;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Rules;

namespace RestaurantOrderCoordination.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/dishes")]
public class DishesController : ControllerBase
{
    private readonly IMenuService _menu;
    public DishesController(IMenuService menu) => _menu = menu;

    /// <summary>Списък/търсене на активни ястия.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DishDto>>> Search([FromQuery] string? search, CancellationToken ct) =>
        Ok(await _menu.GetDishesAsync(search, ct));

    /// <summary>Детайли за ястие. Деактивирани ястия виждат само служители.</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<DishDto>> GetById(int id, CancellationToken ct)
    {
        var includeInactive = OrderStatusRules.IsStaff(User.ToActor().Role);
        return Ok(await _menu.GetDishAsync(id, includeInactive, ct));
    }
}
