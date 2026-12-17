using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

public class MenuService : IMenuService
{
    private readonly IDishRepository _dishes;
    private readonly IUnitOfWork _uow;

    public MenuService(IDishRepository dishes, IUnitOfWork uow)
    {
        _dishes = dishes;
        _uow = uow;
    }

    public async Task<IReadOnlyList<DishDto>> GetDishesAsync(string? search, CancellationToken ct = default)
    {
        var dishes = await _dishes.SearchActiveAsync(search?.Trim(), ct);
        return dishes.Select(d => d.ToDto()).ToList();
    }

    public async Task<DishDto> GetDishAsync(int id, bool includeInactive, CancellationToken ct = default)
    {
        var dish = await _dishes.GetByIdAsync(id, ct);
        if (dish is null || (!dish.IsAvailable && !includeInactive))
            throw new NotFoundException($"Ястие с Id {id} не е намерено.");
        return dish.ToDto();
    }

    public async Task<IReadOnlyList<DishDto>> GetAllDishesAsync(CancellationToken ct = default)
    {
        var dishes = await _dishes.GetAllAsync(ct);
        return dishes.Select(d => d.ToDto()).ToList();
    }

    public async Task<DishDto> CreateDishAsync(SaveDishRequest request, CancellationToken ct = default)
    {
        Validate(request);

        var externalId = string.IsNullOrWhiteSpace(request.ExternalId) ? null : request.ExternalId.Trim();
        if (externalId is not null && await _dishes.GetByExternalIdAsync(externalId, ct) is not null)
            throw new ConflictException($"Ястие с външен Id {externalId} вече е импортирано.");

        var dish = new Dish { ExternalId = externalId };
        Apply(dish, request);

        await _dishes.AddAsync(dish, ct);
        await _uow.SaveChangesAsync(ct);
        return dish.ToDto();
    }

    public async Task<DishDto> UpdateDishAsync(int id, SaveDishRequest request, CancellationToken ct = default)
    {
        Validate(request);

        var dish = await _dishes.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Ястие с Id {id} не е намерено.");

        // Старите поръчки пазят снимки на името и времето, така че редакцията не ги променя.
        // ExternalId не се сменя след създаване.
        Apply(dish, request);
        await _uow.SaveChangesAsync(ct);
        return dish.ToDto();
    }

    private static void Apply(Dish dish, SaveDishRequest r)
    {
        dish.Name = r.Name.Trim();
        dish.Description = r.Description?.Trim();
        dish.PreparationTimeMinutes = r.PreparationTimeMinutes;
        dish.Price = r.Price;
        dish.IsAvailable = r.IsAvailable;
        dish.ImageUrl = r.ImageUrl?.Trim();
    }

    private static void Validate(SaveDishRequest? r)
    {
        if (r is null || string.IsNullOrWhiteSpace(r.Name))
            throw new RequestValidationException("Името на ястието е задължително.");
        if (r.Name.Trim().Length > 200)
            throw new RequestValidationException("Името не може да е по-дълго от 200 символа.");
        if (r.PreparationTimeMinutes <= 0)
            throw new RequestValidationException("Времето за подготовка трябва да е положително число.");
        if (r.Price < 0)
            throw new RequestValidationException("Цената не може да е отрицателна.");
    }
}
