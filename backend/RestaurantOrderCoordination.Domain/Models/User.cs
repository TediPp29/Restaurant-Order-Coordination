namespace RestaurantOrderCoordination.Domain.Models;

public class User
{
    public int Id { get; set; }

    /// <summary>Уникално (без значение на малки/главни букви - пази се в малки букви).</summary>
    public string Username { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; }

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
