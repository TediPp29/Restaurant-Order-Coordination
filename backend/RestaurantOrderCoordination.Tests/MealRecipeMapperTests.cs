using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;

namespace RestaurantOrderCoordination.Tests;

public class MealRecipeMapperTests
{
    [Fact]
    public void ToDish_MapsMealAndLocalMenuValues()
    {
        var meal = new MealDto
        {
            IdMeal = " 52772 ",
            Name = "  Teriyaki Chicken  ",
            Instructions = "Bake until cooked.",
            ThumbnailUrl = "https://example.test/meal.jpg"
        };

        var dish = MealRecipeMapper.ToDish(meal, price: 12.50m, preparationTimeMinutes: 30);

        Assert.Equal("52772", dish.ExternalId);
        Assert.Equal("Teriyaki Chicken", dish.Name);
        Assert.Equal("Bake until cooked.", dish.Description);
        Assert.Equal(12.50m, dish.Price);
        Assert.Equal(30, dish.PreparationTimeMinutes);
        Assert.True(dish.IsAvailable);
        Assert.Equal("https://example.test/meal.jpg", dish.ImageUrl);
        Assert.Equal(0, dish.Id);
    }

    [Fact]
    public void ToDish_RejectsMissingMealId()
    {
        var meal = new MealDto { Name = "Teriyaki Chicken" };

        Assert.Throws<ArgumentException>(
            () => MealRecipeMapper.ToDish(meal, price: 12.50m, preparationTimeMinutes: 30));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void ToDish_RejectsNonPositivePreparationTime(int preparationTimeMinutes)
    {
        var meal = new MealDto { IdMeal = "52772", Name = "Teriyaki Chicken" };

        Assert.Throws<ArgumentOutOfRangeException>(
            () => MealRecipeMapper.ToDish(meal, price: 12.50m, preparationTimeMinutes));
    }
}
