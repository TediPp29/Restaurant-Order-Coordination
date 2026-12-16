using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;

public sealed class MealDbCatalogService(
    IMealDbService mealDb,
    IMenuService menu) : IMealDbCatalogService
{
    public Task<IReadOnlyList<MealDto>> SearchByNameAsync(string name, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new RequestValidationException("A meal search name is required.");

        return mealDb.SearchByNameAsync(name.Trim(), ct);
    }

    public Task<IReadOnlyList<MealDto>> SearchByCategoryAsync(string category, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(category))
            throw new RequestValidationException("A meal category is required.");

        return mealDb.SearchByCategoryAsync(category.Trim(), ct);
    }

    public Task<MealDto?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(id))
            throw new RequestValidationException("A TheMealDB meal ID is required.");

        return mealDb.SearchByIdAsync(id.Trim(), ct);
    }

    public async Task<DishDto> ImportAsDishAsync(
        string id,
        decimal price,
        int preparationTimeMinutes,
        CancellationToken ct = default)
    {
        var meal = await GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"TheMealDB meal '{id}' was not found.");

        var request = MealRecipeMapper.ToSaveDishRequest(meal, price, preparationTimeMinutes);
        return await menu.CreateDishAsync(request, ct);
    }
}
