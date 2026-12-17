using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Services;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Tests.Fakes;

namespace RestaurantOrderCoordination.Tests;

public class MenuServiceTests
{
    private readonly InMemoryStore _store = new();
    private readonly MenuService _sut;

    public MenuServiceTests()
    {
        _store.Dishes.AddRange(new[]
        {
            new Dish { Id = 1, Name = "Шопска салата", PreparationTimeMinutes = 5, IsAvailable = true },
            new Dish { Id = 2, Name = "Мусака", PreparationTimeMinutes = 25, IsAvailable = true },
            new Dish { Id = 3, Name = "Спрян десерт", PreparationTimeMinutes = 5, IsAvailable = false }
        });
        _sut = new MenuService(new FakeDishRepository(_store), new FakeUnitOfWork());
    }

    private static SaveDishRequest Valid(string name = "Пица", int minutes = 15, decimal price = 10m, string? externalId = null) =>
        new(name, "описание", minutes, price, true, null, externalId);

    [Fact]
    public async Task GetDishes_ReturnsOnlyActive_AndSearchFilters()
    {
        var all = await _sut.GetDishesAsync(null);
        Assert.Equal(2, all.Count);
        Assert.DoesNotContain(all, d => d.Name == "Спрян десерт");

        var found = await _sut.GetDishesAsync("мусак");
        Assert.Equal("Мусака", Assert.Single(found).Name);
    }

    [Fact]
    public async Task GetDish_Inactive_IsHiddenUnlessRequested()
    {
        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetDishAsync(3, includeInactive: false));
        Assert.Equal(3, (await _sut.GetDishAsync(3, includeInactive: true)).Id);
        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetDishAsync(999, includeInactive: true));
    }

    [Fact]
    public async Task GetAllDishes_IncludesInactive() =>
        Assert.Equal(3, (await _sut.GetAllDishesAsync()).Count);

    [Fact]
    public async Task Create_SavesTrimmedValues()
    {
        var dish = await _sut.CreateDishAsync(Valid("  Пица  "));

        Assert.Equal("Пица", dish.Name);
        Assert.True(dish.Id > 0);
        Assert.Equal(4, _store.Dishes.Count);
    }

    [Theory]
    [InlineData("", 10, 5)]
    [InlineData("   ", 10, 5)]
    [InlineData("Пица", 0, 5)]
    [InlineData("Пица", -3, 5)]
    [InlineData("Пица", 10, -1)]
    public async Task Create_InvalidInput_IsRejected(string name, int minutes, int price) =>
        await Assert.ThrowsAsync<RequestValidationException>(() => _sut.CreateDishAsync(Valid(name, minutes, price)));

    [Fact]
    public async Task Create_TooLongName_IsRejected() =>
        await Assert.ThrowsAsync<RequestValidationException>(() => _sut.CreateDishAsync(Valid(new string('a', 201))));

    [Fact]
    public async Task Create_WithExternalId_StoresIt_AndRejectsDuplicateImport()
    {
        var imported = await _sut.CreateDishAsync(Valid("Arrabiata", externalId: "52771"));
        Assert.Equal("52771", imported.ExternalId);

        await Assert.ThrowsAsync<ConflictException>(() =>
            _sut.CreateDishAsync(Valid("Arrabiata копие", externalId: "52771")));
    }

    [Fact]
    public async Task Update_ChangesFields_AndCanDeactivate()
    {
        var updated = await _sut.UpdateDishAsync(1, new SaveDishRequest("Салата нова", null, 7, 8.5m, false, null, null));

        Assert.Equal("Салата нова", updated.Name);
        Assert.Equal(7, updated.PreparationTimeMinutes);
        Assert.False(updated.IsAvailable);
        Assert.DoesNotContain(await _sut.GetDishesAsync(null), d => d.Id == 1);
    }

    [Fact]
    public async Task Update_DoesNotChangeExternalId()
    {
        var imported = await _sut.CreateDishAsync(Valid("Arrabiata", externalId: "52771"));
        var updated = await _sut.UpdateDishAsync(imported.Id, Valid("Arrabiata 2", externalId: "OTHER"));
        Assert.Equal("52771", updated.ExternalId);
    }

    [Fact]
    public async Task Update_Unknown_ThrowsNotFound() =>
        await Assert.ThrowsAsync<NotFoundException>(() => _sut.UpdateDishAsync(999, Valid()));
}
