using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface IAuthService
{
    /// <summary>Публична регистрация - винаги създава клиент (Customer).</summary>
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);

    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);

    /// <summary>Създаване на потребител с избрана роля (само управител - проверява се в API).</summary>
    Task<UserDto> CreateUserAsync(CreateUserRequest request, CancellationToken ct = default);

    /// <summary>Всички профили, които не са изтрити (служители и клиентски профили на маси).</summary>
    Task<IReadOnlyList<UserDto>> GetUsersAsync(CancellationToken ct = default);

    /// <summary>
    /// Изтрива профил. Редът остава в базата заради историята на поръчките, но профилът не може да влиза
    /// и името му се освобождава. Собственият профил не може да се изтрие.
    /// </summary>
    Task DeleteUserAsync(int id, Actor actor, CancellationToken ct = default);
}
