using System.ComponentModel.DataAnnotations;

namespace RestaurantOrderCoordination.Api.DTOs;

/// <summary>A TheMealDB meal returned in search results.</summary>
public sealed record MealSearchResultResponse(
    string ExternalId,
    string? Name,
    string? Category,
    string? Area,
    string? ThumbnailUrl);

/// <summary>Recipe details returned by TheMealDB.</summary>
public sealed record MealDetailsResponse(
    string ExternalId,
    string? Name,
    string? Category,
    string? Area,
    string? Instructions,
    string? ThumbnailUrl,
    string? Tags,
    string? YoutubeUrl,
    IReadOnlyList<string> IngredientsWithMeasures);

/// <summary>Local menu values required to import a TheMealDB meal as a dish.</summary>
public sealed record ImportMealDishRequest
{
    /// <summary>Restaurant-specific price for the dish.</summary>
    [Range(typeof(decimal), "0", "99999999.99")]
    public decimal Price { get; init; }

    /// <summary>Restaurant-specific preparation time in minutes.</summary>
    [Range(1, int.MaxValue)]
    public int PreparationTimeMinutes { get; init; }
}
