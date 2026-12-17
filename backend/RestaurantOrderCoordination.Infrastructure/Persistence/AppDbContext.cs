using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Dish> Dishes => Set<Dish>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<OrderStatusHistory> OrderStatusHistory => Set<OrderStatusHistory>();
    public DbSet<KitchenState> KitchenStates => Set<KitchenState>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.ToTable("Users");
            e.Property(x => x.Username).HasMaxLength(24).IsRequired();
            e.HasIndex(x => x.Username).IsUnique();
            e.Property(x => x.PasswordHash).HasMaxLength(512).IsRequired();
            e.Property(x => x.Role).HasConversion<string>().HasMaxLength(20).IsRequired();
        });

        b.Entity<Dish>(e =>
        {
            e.ToTable("Dishes", t =>
            {
                t.HasCheckConstraint("CK_Dishes_PreparationTimeMinutes", "[PreparationTimeMinutes] > 0");
                t.HasCheckConstraint("CK_Dishes_Price", "[Price] >= 0");
            });
            e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.ImageUrl).HasMaxLength(500);
            e.Property(x => x.Price).HasPrecision(10, 2);
            e.Property(x => x.ExternalId).HasMaxLength(50);
            e.HasIndex(x => x.Name);
            // Едно ястие от TheMealDB не може да се импортира два пъти.
            e.HasIndex(x => x.ExternalId).IsUnique().HasFilter("[ExternalId] IS NOT NULL");
        });

        b.Entity<Order>(e =>
        {
            e.ToTable("Orders");
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasIndex(x => x.Status);
            e.HasOne(x => x.User)
                .WithMany(u => u.Orders)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<OrderItem>(e =>
        {
            e.ToTable("OrderItems", t => t.HasCheckConstraint("CK_OrderItems_Quantity", "[Quantity] > 0"));
            e.Property(x => x.DishNameSnapshot).HasMaxLength(200).IsRequired();
            e.HasOne(x => x.Order)
                .WithMany(o => o.Items)
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
            // Ястие от историческа поръчка не може да се изтрие - деактивира се.
            e.HasOne(x => x.Dish)
                .WithMany()
                .HasForeignKey(x => x.DishId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<OrderStatusHistory>(e =>
        {
            e.ToTable("OrderStatusHistory");
            e.Property(x => x.OldStatus).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.NewStatus).HasConversion<string>().HasMaxLength(20).IsRequired();
            e.HasOne(x => x.Order)
                .WithMany(o => o.StatusHistory)
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne<User>()
                .WithMany()
                .HasForeignKey(x => x.ChangedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<KitchenState>(e =>
        {
            e.ToTable("KitchenState", t => t.HasCheckConstraint("CK_KitchenState_LoadLevel", "[LoadLevel] BETWEEN 1 AND 3"));
            e.Property(x => x.Id).ValueGeneratedNever();
            // Точно един ред; нивото по подразбиране е 1.
            e.HasData(new KitchenState
            {
                Id = 1,
                LoadLevel = 1,
                UpdatedAt = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc)
            });
        });
    }
}
