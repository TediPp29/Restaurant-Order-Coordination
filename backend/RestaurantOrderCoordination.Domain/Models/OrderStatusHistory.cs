namespace RestaurantOrderCoordination.Domain.Models;

public class OrderStatusHistory
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    /// <summary>null при първоначалното създаване на поръчката.</summary>
    public OrderStatus? OldStatus { get; set; }
    public OrderStatus NewStatus { get; set; }

    public DateTime ChangedAt { get; set; }

    /// <summary>Id на потребителя, извършил промяната.</summary>
    public int ChangedBy { get; set; }
}
