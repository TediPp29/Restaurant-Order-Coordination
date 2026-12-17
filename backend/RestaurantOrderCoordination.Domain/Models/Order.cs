namespace RestaurantOrderCoordination.Domain.Models;

public class Order
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>Номер на масата (при поръчка от сервитьор).</summary>
    public int? TableNumber { get; set; }

    public DateTime CreatedAt { get; set; }
    public OrderStatus Status { get; set; }

    /// <summary>Вътрешна прогноза в минути (може да е дробна). В интерфейса се закръгля нагоре.</summary>
    public double? EstimatedMinutes { get; set; }

    /// <summary>SQL Server rowversion - защита от едновременни промени на една поръчка.</summary>
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public ICollection<OrderStatusHistory> StatusHistory { get; set; } = new List<OrderStatusHistory>();
}
