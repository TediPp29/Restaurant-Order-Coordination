using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using RestaurantOrderCoordination.Api.Middleware;
using RestaurantOrderCoordination.Application.Common;

namespace RestaurantOrderCoordination.Tests;

public class ExceptionHandlingMiddlewareTests
{
    private static async Task<int> StatusFor(Exception exception)
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        var middleware = new ExceptionHandlingMiddleware(_ => throw exception, NullLogger<ExceptionHandlingMiddleware>.Instance);

        await middleware.InvokeAsync(context);

        return context.Response.StatusCode;
    }

    [Fact] public async Task Validation_Is400() => Assert.Equal(400, await StatusFor(new RequestValidationException("x")));
    [Fact] public async Task Authentication_Is401() => Assert.Equal(401, await StatusFor(new AuthenticationFailedException("x")));
    [Fact] public async Task Forbidden_Is403() => Assert.Equal(403, await StatusFor(new ForbiddenException("x")));
    [Fact] public async Task NotFound_Is404() => Assert.Equal(404, await StatusFor(new NotFoundException("x")));
    [Fact] public async Task Conflict_Is409() => Assert.Equal(409, await StatusFor(new ConflictException("x")));
    [Fact] public async Task ConcurrencyConflict_Is409() => Assert.Equal(409, await StatusFor(new DbUpdateConcurrencyException("x")));
    [Fact] public async Task Unexpected_Is500() => Assert.Equal(500, await StatusFor(new InvalidOperationException("secret internals")));

    [Fact]
    public async Task Unexpected_DoesNotLeakInternalMessage()
    {
        var context = new DefaultHttpContext();
        var body = new MemoryStream();
        context.Response.Body = body;
        var middleware = new ExceptionHandlingMiddleware(
            _ => throw new InvalidOperationException("secret internals"), NullLogger<ExceptionHandlingMiddleware>.Instance);

        await middleware.InvokeAsync(context);

        body.Position = 0;
        var text = await new StreamReader(body).ReadToEndAsync();
        Assert.DoesNotContain("secret internals", text);
    }
}
