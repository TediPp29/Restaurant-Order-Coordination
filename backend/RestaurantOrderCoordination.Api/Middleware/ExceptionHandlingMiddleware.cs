using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestaurantOrderCoordination.Application.Common;

namespace RestaurantOrderCoordination.Api.Middleware;

/// <summary>Превръща изключенията на приложния слой в HTTP кодове (арх. проект, т. 4.3).</summary>
public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            var (status, title) = ex switch
            {
                RequestValidationException => (StatusCodes.Status400BadRequest, "Невалиден вход"),
                AuthenticationFailedException => (StatusCodes.Status401Unauthorized, "Липсва удостоверяване"),
                ForbiddenException => (StatusCodes.Status403Forbidden, "Недостатъчни права"),
                NotFoundException => (StatusCodes.Status404NotFound, "Ресурсът не е намерен"),
                ConflictException => (StatusCodes.Status409Conflict, "Конфликт"),
                DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Данните са променени от друг потребител"),
                _ => (StatusCodes.Status500InternalServerError, "Неочаквана грешка")
            };

            if (status == StatusCodes.Status500InternalServerError)
                _logger.LogError(ex, "Необработено изключение при {Method} {Path}.", context.Request.Method, context.Request.Path);

            if (context.Response.HasStarted) throw;

            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(new ProblemDetails
            {
                Status = status,
                Title = title,
                // Вътрешните детайли на 500 и на конкурентните промени не се връщат към клиента.
                Detail = ex switch
                {
                    DbUpdateConcurrencyException => "Поръчката е променена междувременно. Презаредете и опитайте отново.",
                    _ when status == StatusCodes.Status500InternalServerError => "Възникна вътрешна грешка.",
                    _ => ex.Message
                }
            });
        }
    }
}
