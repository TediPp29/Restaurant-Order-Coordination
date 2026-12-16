using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;

namespace RestaurantOrderCoordination.Tests;

public class MealRecipeMapperTests
{
    [Fact]
    public void ToSaveDishRequest_MapsMealAndLocalMenuValues()
    {
        var meal = new MealDto
        {
            IdMeal = " 52772 ",
            Name = "  Teriyaki Chicken  ",
            Instructions = "Bake until cooked.",
            ThumbnailUrl = "https://example.test/meal.jpg"
        };

        var request = MealRecipeMapper.ToSaveDishRequest(meal, price: 12.50m, preparationTimeMinutes: 30);

        Assert.Equal("52772", request.ExternalId);
        Assert.Equal("Teriyaki Chicken", request.Name);
        Assert.Equal("Bake until cooked.", request.Description);
        Assert.Equal(12.50m, request.Price);
        Assert.Equal(30, request.PreparationTimeMinutes);
        Assert.True(request.IsAvailable);
        Assert.Equal("https://example.test/meal.jpg", request.ImageUrl);
    }

    [Fact]
    public void ToSaveDishRequest_RejectsMissingMealId()
    {
        var meal = new MealDto { Name = "Teriyaki Chicken" };

        Assert.Throws<ArgumentException>(
            () => MealRecipeMapper.ToSaveDishRequest(meal, price: 12.50m, preparationTimeMinutes: 30));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void ToSaveDishRequest_RejectsNonPositivePreparationTime(int preparationTimeMinutes)
    {
        var meal = new MealDto { IdMeal = "52772", Name = "Teriyaki Chicken" };

        Assert.Throws<ArgumentOutOfRangeException>(
            () => MealRecipeMapper.ToSaveDishRequest(meal, price: 12.50m, preparationTimeMinutes));
    }
}
