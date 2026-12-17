using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;

public static class MealRecipeMapper
{
    public static SaveDishRequest ToSaveDishRequest(
        MealDto meal,
        decimal price,
        int preparationTimeMinutes)
    {
        ArgumentNullException.ThrowIfNull(meal);

        if (string.IsNullOrWhiteSpace(meal.IdMeal))
        {
            throw new ArgumentException("The meal must have a TheMealDB ID.", nameof(meal));
        }

        if (string.IsNullOrWhiteSpace(meal.Name))
        {
            throw new ArgumentException("The meal must have a name.", nameof(meal));
        }

        if (price < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(price), "Price cannot be negative.");
        }

        if (preparationTimeMinutes <= 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(preparationTimeMinutes),
                "Preparation time must be greater than zero.");
        }

        return new SaveDishRequest(
            meal.Name.Trim(),
            meal.Instructions,
            preparationTimeMinutes,
            price,
            true,
            meal.ThumbnailUrl,
            meal.IdMeal.Trim());
    }
}
