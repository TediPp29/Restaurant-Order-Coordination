using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RestaurantOrderCoordination.Api.DTOs;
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
    private readonly IMealDbCatalogService _mealDb;

    public AdminController(IMenuService menu, IAuthService auth, IMealDbCatalogService mealDb)
    {
        _menu = menu;
        _auth = auth;
        _mealDb = mealDb;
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

    /// <summary>Всички профили: служители и клиентски профили на маси (без изтритите).</summary>
    [HttpGet("users")]
    public async Task<ActionResult<IReadOnlyList<UserDto>>> GetUsers(CancellationToken ct) =>
        Ok(await _auth.GetUsersAsync(ct));

    /// <summary>
    /// Изтриване на профил (напуснал служител, премахната маса). 404 - няма такъв, 409 - собственият профил.
    /// </summary>
    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id, CancellationToken ct)
    {
        await _auth.DeleteUserAsync(id, User.ToActor(), ct);
        return NoContent();
    }

    /// <summary>Търсене на ястия в TheMealDB по име.</summary>
    [HttpGet("meals/search")]
    public async Task<ActionResult<IReadOnlyList<MealSearchResultResponse>>> SearchMeals(
        [FromQuery] string name,
        CancellationToken ct)
    {
        var meals = await _mealDb.SearchByNameAsync(name, ct);
        return Ok(meals.Select(ToSearchResult).ToArray());
    }

    /// <summary>Търсене на ястия в TheMealDB по категория.</summary>
    [HttpGet("meals/categories/{category}")]
    public async Task<ActionResult<IReadOnlyList<MealSearchResultResponse>>> SearchMealsByCategory(
        string category,
        CancellationToken ct)
    {
        var meals = await _mealDb.SearchByCategoryAsync(category, ct);
        return Ok(meals.Select(ToSearchResult).ToArray());
    }

    /// <summary>Връща пълните данни за рецепта от TheMealDB.</summary>
    [HttpGet("meals/{mealId}")]
    public async Task<ActionResult<MealDetailsResponse>> GetMeal(string mealId, CancellationToken ct)
    {
        var meal = await _mealDb.GetByIdAsync(mealId, ct);
        if (meal is null)
            return NotFound();

        return Ok(new MealDetailsResponse(
            meal.IdMeal,
            meal.Name,
            meal.Category,
            meal.Area,
            meal.Instructions,
            meal.ThumbnailUrl,
            meal.Tags,
            meal.YoutubeUrl,
            meal.IngredientsWithMeasures));
    }

    /// <summary>Импортира ястие от TheMealDB в менюто с локални цена и време за подготовка.</summary>
    [HttpPost("meals/{mealId}/import")]
    public async Task<ActionResult<DishDto>> ImportMeal(
        string mealId,
        ImportMealDishRequest request,
        CancellationToken ct)
    {
        var dish = await _mealDb.ImportAsDishAsync(
            mealId,
            request.Price,
            request.PreparationTimeMinutes,
            ct);

        return Created($"/api/dishes/{dish.Id}", dish);
    }

    private static MealSearchResultResponse ToSearchResult(MealDto meal) =>
        new(meal.IdMeal, meal.Name, meal.Category, meal.Area, meal.ThumbnailUrl);
}
