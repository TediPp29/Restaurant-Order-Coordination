using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RestaurantOrderCoordination.Api.Security;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Api.Controllers;

/// <summary>Административни операции - само управител.</summary>
[ApiController]
[Authorize(Roles = Roles.Manager)]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly IMenuService _menu;
    private readonly IAuthService _auth;

    public AdminController(IMenuService menu, IAuthService auth)
    {
        _menu = menu;
        _auth = auth;
    }

    /// <summary>Всички ястия, включително деактивираните.</summary>
    [HttpGet("dishes")]
    public async Task<ActionResult<IReadOnlyList<DishDto>>> GetDishes(CancellationToken ct) =>
        Ok(await _menu.GetAllDishesAsync(ct));

    [HttpPost("dishes")]
    public async Task<ActionResult<DishDto>> CreateDish(SaveDishRequest request, CancellationToken ct)
    {
        var dish = await _menu.CreateDishAsync(request, ct);
        return CreatedAtAction(nameof(GetDishes), new { id = dish.Id }, dish);
    }

    /// <summary>Редакция и деактивиране (IsAvailable = false). Ястия не се изтриват.</summary>
    [HttpPut("dishes/{id:int}")]
    public async Task<ActionResult<DishDto>> UpdateDish(int id, SaveDishRequest request, CancellationToken ct) =>
        Ok(await _menu.UpdateDishAsync(id, request, ct));

    /// <summary>Създаване на служебен потребител (сервитьор, готвач, управител).</summary>
    [HttpPost("users")]
    public async Task<ActionResult<UserDto>> CreateUser(CreateUserRequest request, CancellationToken ct) =>
        Ok(await _auth.CreateUserAsync(request, ct));
}
