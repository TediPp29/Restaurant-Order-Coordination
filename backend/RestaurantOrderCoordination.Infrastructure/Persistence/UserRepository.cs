using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Infrastructure.Persistence;

public class UserRepository : IUserRepository
{
    private readonly AppDbContext _db;
    public UserRepository(AppDbContext db) => _db = db;

    public Task<User?> GetByUsernameAsync(string username, CancellationToken ct = default) =>
        _db.Users.FirstOrDefaultAsync(u => u.Username == username, ct);

    public Task<User?> GetByIdAsync(int id, CancellationToken ct = default) =>
        _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);

    public async Task AddAsync(User user, CancellationToken ct = default) =>
        await _db.Users.AddAsync(user, ct);

    public async Task<IReadOnlyList<User>> ListActiveAsync(CancellationToken ct = default) =>
        await _db.Users
            .AsNoTracking()
            .Where(u => !u.IsDeleted)
            .OrderBy(u => u.Role)
            .ThenBy(u => u.Username)
            .ToListAsync(ct);
}
