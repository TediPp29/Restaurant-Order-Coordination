using System.Security.Claims;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.SignalR;
using RestaurantOrderCoordination.Api.Hubs;
using RestaurantOrderCoordination.Api.Hubs.Authorization;
using RestaurantOrderCoordination.Api.Middleware;
using RestaurantOrderCoordination.Api.Security;
using RestaurantOrderCoordination.Application;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Infrastructure;
using RestaurantOrderCoordination.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddSignalR();
builder.Services.AddSingleton<IHubContext, OrdersHubContextAdapter>();   // за NotificationService на Човек 3

builder.Services.AddApplication();
builder.Services.AddInfrastructure();                          // TheMealDB (Човек 3)
builder.Services.AddPersistence(builder.Configuration);         // EF Core, repositories, хеширане на пароли
builder.Services.AddScoped<IOrderAccessChecker, OrderAccessChecker>();

// ---- JWT удостоверяване ----
var jwtSection = builder.Configuration.GetSection("Jwt");
builder.Services.Configure<JwtOptions>(jwtSection);
var jwt = jwtSection.Get<JwtOptions>() ?? new JwtOptions();
if (string.IsNullOrWhiteSpace(jwt.Key) || Encoding.UTF8.GetByteCount(jwt.Key) < 32)
    throw new InvalidOperationException(
        "Jwt:Key липсва или е твърде къс (минимум 32 символа). Задайте го с 'dotnet user-secrets' - не го commit-вайте.");

builder.Services.AddSingleton<ITokenService, JwtTokenService>();
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            RoleClaimType = ClaimTypes.Role,
            NameClaimType = ClaimTypes.Name
        };

        // SignalR през WebSocket не може да праща Authorization хедър, затова клиентът подава токена
        // като ?access_token=... Приемаме го само за пътищата на хъбовете (/hubs/...).
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                if (!string.IsNullOrEmpty(accessToken) && context.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                    context.Token = accessToken;
                return Task.CompletedTask;
            }
        };
    });
builder.Services.AddAuthorization();

builder.Services
    .AddControllers()
    // Статусите и ролите се пращат и приемат като текст ("Pending", "Chef"), не като числа.
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// ---- Миграции и демо данни (само ако е включено в конфигурацията) ----
if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    // В Docker базата може да стартира по-бавно от API-то, затова няколко опита с пауза.
    for (var attempt = 1; ; attempt++)
    {
        try
        {
            await db.Database.MigrateAsync();
            break;
        }
        catch (Exception ex) when (attempt < 10)
        {
            app.Logger.LogWarning(ex, "Базата още не е достъпна (опит {Attempt} от 10). Нов опит след 3 секунди.", attempt);
            await Task.Delay(TimeSpan.FromSeconds(3));
        }
    }
    await DbSeeder.SeedAsync(
        db,
        scope.ServiceProvider.GetRequiredService<IPasswordHasher>(),
        app.Configuration["Seed:DemoPassword"]);
}

// Configure the HTTP request pipeline.
app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<OrdersHub>("/hubs/orders").RequireAuthorization();

app.Run();

// Нужно, за да може Program да се ползва от тестове (WebApplicationFactory).
public partial class Program { }
