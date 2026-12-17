namespace RestaurantOrderCoordination.Domain.Models;

/// <summary>Текущо състояние на кухнята. В базата има точно един ред (Id = 1).</summary>
public class KitchenState
{
    public int Id { get; set; }

    /// <summary>Ниво на натоварване: 1 (ниско), 2 (средно), 3 (високо).</summary>
    public int LoadLevel { get; set; } = 1;

    public DateTime UpdatedAt { get; set; }
}
