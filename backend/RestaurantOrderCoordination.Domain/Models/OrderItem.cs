namespace RestaurantOrderCoordination.Domain.Models;

public class OrderItem
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int DishId { get; set; }
    public Dish? Dish { get; set; }

    public int Quantity { get; set; }

    /// <summary>Снимки на името и времето: старите поръчки остават верни, дори ястието да се редактира.</summary>
    public string DishNameSnapshot { get; set; } = string.Empty;
    public int PreparationTimeSnapshot { get; set; }
}
