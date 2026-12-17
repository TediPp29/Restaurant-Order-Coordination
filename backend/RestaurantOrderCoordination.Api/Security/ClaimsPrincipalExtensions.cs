using System.Security.Claims;
using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Api.Security;

public static class ClaimsPrincipalExtensions
{
    /// <summary>Идентичността на извикващия идва само от валидирания JWT, никога от тялото на заявката.</summary>
    public static Actor ToActor(this ClaimsPrincipal user)
    {
        var id = user.FindFirstValue(ClaimTypes.NameIdentifier);
        var role = user.FindFirstValue(ClaimTypes.Role);

        if (!int.TryParse(id, out var userId) || !Enum.TryParse<UserRole>(role, out var userRole))
            throw new AuthenticationFailedException("Невалиден токен.");

        return new Actor(userId, userRole);
    }
}

/// <summary>Константи за [Authorize(Roles = ...)].</summary>
public static class Roles
{
    public const string Waiter = nameof(UserRole.Waiter);
    public const string Chef = nameof(UserRole.Chef);
    public const string Manager = nameof(UserRole.Manager);
    public const string Staff = $"{Waiter},{Chef},{Manager}";
    public const string KitchenControl = $"{Chef},{Manager}";
}
