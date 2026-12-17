using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IAuthService
{
    /// <summary>Публична регистрация - винаги създава клиент (Customer).</summary>
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);

    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);

    /// <summary>Създаване на потребител с избрана роля (само управител - проверява се в API).</summary>
    Task<UserDto> CreateUserAsync(CreateUserRequest request, CancellationToken ct = default);
}
