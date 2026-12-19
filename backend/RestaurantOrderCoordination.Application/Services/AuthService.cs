using System.Text.RegularExpressions;
using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Services;

public class AuthService : IAuthService
{
    private const int MinPasswordLength = 8;

    // Същото правило като във фронтенда (validation.js): 3-24 латински букви, цифри, точка, _ или -.
    private static readonly Regex UsernamePattern = new("^[A-Za-z0-9._-]{3,24}$", RegexOptions.Compiled);

    private readonly IUserRepository _users;
    private readonly IPasswordHasher _hasher;
    private readonly ITokenService _tokens;
    private readonly IUnitOfWork _uow;

    public AuthService(IUserRepository users, IPasswordHasher hasher, ITokenService tokens, IUnitOfWork uow)
    {
        _users = users;
        _hasher = hasher;
        _tokens = tokens;
        _uow = uow;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var user = await CreateInternalAsync(request?.Username, request?.Password, UserRole.Customer, ct);
        return new AuthResponse(_tokens.CreateToken(user), user.Id, user.Username, user.Role);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var username = Normalize(request?.Username);
        var user = await _users.GetByUsernameAsync(username, ct);

        // Еднакво съобщение за непознато име и грешна парола - не издаваме кои имена съществуват.
        if (user is null || user.IsDeleted || !_hasher.Verify(user.PasswordHash, request?.Password ?? string.Empty))
            throw new AuthenticationFailedException("Невалидно потребителско име или парола.");

        return new AuthResponse(_tokens.CreateToken(user), user.Id, user.Username, user.Role);
    }

    public async Task<UserDto> CreateUserAsync(CreateUserRequest request, CancellationToken ct = default)
    {
        var user = await CreateInternalAsync(request?.Username, request?.Password, request?.Role ?? UserRole.Customer, ct);
        return new UserDto(user.Id, user.Username, user.Role);
    }

    public async Task<IReadOnlyList<UserDto>> GetUsersAsync(CancellationToken ct = default)
    {
        var users = await _users.ListActiveAsync(ct);
        return users.Select(u => new UserDto(u.Id, u.Username, u.Role)).ToList();
    }

    public async Task DeleteUserAsync(int id, Actor actor, CancellationToken ct = default)
    {
        var user = await _users.GetByIdAsync(id, ct);
        if (user is null || user.IsDeleted)
            throw new NotFoundException($"Потребител с Id {id} не е намерен.");

        // Управителят, който прави заявката, е винаги активен, затова винаги остава поне един управител.
        if (user.Id == actor.Id)
            throw new ConflictException("Не можете да изтриете собствения си профил.");

        // Поръчките и историята на статусите сочат към потребителя (FK с Restrict), затова редът не се трие.
        // Името се сменя, за да може да се създаде нов профил със същото име (например за маса).
        user.IsDeleted = true;
        user.Username = $"deleted-{user.Id}";
        await _uow.SaveChangesAsync(ct);
    }

    private async Task<User> CreateInternalAsync(string? usernameInput, string? password, UserRole role, CancellationToken ct)
    {
        var username = Normalize(usernameInput);
        if (!UsernamePattern.IsMatch(username))
            throw new RequestValidationException("Потребителското име трябва да е 3-24 латински букви, цифри, точка, _ или -.");
        if (string.IsNullOrEmpty(password) || password.Length < MinPasswordLength)
            throw new RequestValidationException($"Паролата трябва да е поне {MinPasswordLength} символа.");

        if (await _users.GetByUsernameAsync(username, ct) is not null)
            throw new ConflictException("Вече съществува потребител с това име.");

        var user = new User { Username = username, PasswordHash = _hasher.Hash(password), Role = role };
        await _users.AddAsync(user, ct);
        await _uow.SaveChangesAsync(ct);
        return user;
    }

    // Имената се пазят в малки букви, за да са уникални без значение от регистъра.
    private static string Normalize(string? username) => (username ?? string.Empty).Trim().ToLowerInvariant();
}
