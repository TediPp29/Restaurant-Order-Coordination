using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Application.Services;
using RestaurantOrderCoordination.Infrastructure.Integrations.TheMealDb;
using RestaurantOrderCoordination.Tests.Fakes;

namespace RestaurantOrderCoordination.Tests;

public sealed class MealDbCatalogServiceTests
{
    [Fact]
    public async Task ImportAsDish_UsesMealDataAndLocalMenuValues()
    {
        var store = new InMemoryStore();
        var meal = CreateMeal();
        var service = CreateService(store, meal);

        var imported = await service.ImportAsDishAsync("52772", 12.50m, 30);

        Assert.Equal("52772", imported.ExternalId);
        Assert.Equal("Teriyaki Chicken", imported.Name);
        Assert.Equal("Bake until cooked.", imported.Description);
        Assert.Equal(12.50m, imported.Price);
        Assert.Equal(30, imported.PreparationTimeMinutes);
        Assert.Equal("https://example.test/meal.jpg", imported.ImageUrl);
        var storedDish = Assert.Single(store.Dishes);
        Assert.Equal(imported.Id, storedDish.Id);
    }

    [Fact]
    public async Task ImportAsDish_RejectsDuplicateExternalId()
    {
        var store = new InMemoryStore();
        var service = CreateService(store, CreateMeal());

        await service.ImportAsDishAsync("52772", 12.50m, 30);

        await Assert.ThrowsAsync<ConflictException>(() =>
            service.ImportAsDishAsync("52772", 12.50m, 30));
    }

    [Fact]
    public async Task ImportAsDish_ThrowsNotFoundWhenMealDoesNotExist()
    {
        var service = CreateService(new InMemoryStore(), meal: null);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.ImportAsDishAsync("missing", 12.50m, 30));
    }

    private static MealDbCatalogService CreateService(InMemoryStore store, MealDto? meal) =>
        new(new StubMealDbService(meal), new MenuService(new FakeDishRepository(store), new FakeUnitOfWork()));

    private static MealDto CreateMeal() =>
        new()
        {
            IdMeal = " 52772 ",
            Name = "  Teriyaki Chicken  ",
            Instructions = "Bake until cooked.",
            ThumbnailUrl = "https://example.test/meal.jpg"
        };

    private sealed class StubMealDbService(MealDto? meal) : IMealDbService
    {
        public Task<IReadOnlyList<MealDto>> SearchByNameAsync(string name, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<MealDto>>(meal is null ? [] : [meal]);

        public Task<IReadOnlyList<MealDto>> SearchByCategoryAsync(string category, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<MealDto>>(meal is null ? [] : [meal]);

        public Task<MealDto?> SearchByIdAsync(string id, CancellationToken cancellationToken) =>
            Task.FromResult(meal);

        public Task<MealDto?> GetRandomMealAsync(CancellationToken cancellationToken) =>
            Task.FromResult(meal);
    }
}
