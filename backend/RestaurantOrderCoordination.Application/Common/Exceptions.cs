using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Common;

/// <summary>Невалиден вход -> HTTP 400.</summary>
public class RequestValidationException(string message) : Exception(message);

/// <summary>Липсваща или невалидна идентификация -> HTTP 401.</summary>
public class AuthenticationFailedException(string message) : Exception(message);

/// <summary>Недостатъчни права -> HTTP 403.</summary>
public class ForbiddenException(string message) : Exception(message);

/// <summary>Липсващ ресурс -> HTTP 404.</summary>
public class NotFoundException(string message) : Exception(message);

/// <summary>Конфликт или недопустим преход -> HTTP 409.</summary>
public class ConflictException(string message) : Exception(message);

/// <summary>Потребителят, извършващ операцията. Взема се от JWT токена, никога от тялото на заявката.</summary>
public sealed record Actor(int Id, UserRole Role);
