using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Tests.Fakes;

public class FakeDishRepository(InMemoryStore store) : IDishRepository
{
    public Task<List<Dish>> SearchActiveAsync(string? search, CancellationToken ct = default) =>
        Task.FromResult(store.Dishes
            .Where(d => d.IsAvailable
                && (string.IsNullOrWhiteSpace(search) || d.Name.Contains(search, StringComparison.OrdinalIgnoreCase)))
            .ToList());

    public Task<List<Dish>> GetAllAsync(CancellationToken ct = default) =>
        Task.FromResult(store.Dishes.ToList());

    public Task<Dish?> GetByIdAsync(int id, CancellationToken ct = default) =>
        Task.FromResult(store.Dishes.FirstOrDefault(d => d.Id == id));

    public Task<List<Dish>> GetByIdsAsync(IReadOnlyCollection<int> ids, CancellationToken ct = default) =>
        Task.FromResult(store.Dishes.Where(d => ids.Contains(d.Id)).ToList());

    public Task<Dish?> GetByExternalIdAsync(string externalId, CancellationToken ct = default) =>
        Task.FromResult(store.Dishes.FirstOrDefault(d => d.ExternalId == externalId));

    public Task AddAsync(Dish dish, CancellationToken ct = default)
    {
        dish.Id = store.Dishes.Count == 0 ? 1 : store.Dishes.Max(d => d.Id) + 1;
        store.Dishes.Add(dish);
        return Task.CompletedTask;
    }
}

public class FakeUserRepository(InMemoryStore store) : IUserRepository
{
    public Task<User?> GetByUsernameAsync(string username, CancellationToken ct = default) =>
        Task.FromResult(store.Users.FirstOrDefault(u => u.Username == username));

    public Task<User?> GetByIdAsync(int id, CancellationToken ct = default) =>
        Task.FromResult(store.Users.FirstOrDefault(u => u.Id == id));

    public Task AddAsync(User user, CancellationToken ct = default)
    {
        user.Id = store.Users.Count == 0 ? 1 : store.Users.Max(u => u.Id) + 1;
        store.Users.Add(user);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<User>> ListActiveAsync(CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<User>>(store.Users
            .Where(u => !u.IsDeleted)
            .OrderBy(u => u.Role.ToString(), StringComparer.Ordinal)
            .ThenBy(u => u.Username, StringComparer.Ordinal)
            .ToList());
}

public class FakeUnitOfWork : IUnitOfWork
{
    public int SaveCount { get; private set; }

    public Task SaveChangesAsync(CancellationToken ct = default)
    {
        SaveCount++;
        return Task.CompletedTask;
    }

    public Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default) =>
        action(ct);
}

public class FakePasswordHasher : IPasswordHasher
{
    public string Hash(string password) => "hashed:" + password;
    public bool Verify(string hash, string password) => hash == "hashed:" + password;
}

public class FakeTokenService : ITokenService
{
    public string CreateToken(User user) => $"token-for-{user.Id}-{user.Role}";
}
