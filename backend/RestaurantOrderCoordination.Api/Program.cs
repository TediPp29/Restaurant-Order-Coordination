using RestaurantOrderCoordination.Api.Hubs;
using RestaurantOrderCoordination.Api.Hubs.Authorization;
using RestaurantOrderCoordination.Application;
using RestaurantOrderCoordination.Application.Interfaces;
using RestaurantOrderCoordination.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddSignalR();

builder.Services.AddApplication();
builder.Services.AddInfrastructure();
builder.Services.AddScoped<IOrderAccessChecker, OrderAccessChecker>();
builder.Services.AddControllers();

var app = builder.Build();

// Configure the HTTP request pipeline.

app.UseHttpsRedirection();
app.UseAuthorization();

app.MapControllers();
app.MapHub<OrdersHub>("/hubs/orders").RequireAuthorization();

app.Run();
