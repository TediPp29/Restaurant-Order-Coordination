using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;

public static class MealRecipeMapper
{
    public static Dish ToDish(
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

        return new Dish
        {
            Name = meal.Name.Trim(),
            Description = meal.Instructions,
            PreparationTimeMinutes = preparationTimeMinutes,
            Price = price,
            IsAvailable = true,
            ImageUrl = meal.ThumbnailUrl,
            ExternalId = meal.IdMeal.Trim()
        };
    }
}
