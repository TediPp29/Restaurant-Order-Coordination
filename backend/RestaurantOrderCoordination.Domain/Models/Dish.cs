namespace RestaurantOrderCoordination.Domain.Models;

public class Dish
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    /// <summary>Ориентировъчно време за подготовка в минути (&gt; 0). Не идва от TheMealDB - въвежда се при нас.</summary>
    public int PreparationTimeMinutes { get; set; }

    public decimal Price { get; set; }

    /// <summary>false = деактивирано ястие: не може да се добавя към нови поръчки, но историята се пази.</summary>
    public bool IsAvailable { get; set; } = true;

    public string? ImageUrl { get; set; }

    /// <summary>Идентификатор в TheMealDB (idMeal), ако ястието е импортирано. Пази от повторен импорт.</summary>
    public string? ExternalId { get; set; }
}
