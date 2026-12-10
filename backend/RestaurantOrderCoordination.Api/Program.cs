using RestaurantOrderCoordination.Api.Hubs;
using RestaurantOrderCoordination.Application;
using RestaurantOrderCoordination.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddSignalR();

builder.Services.AddApplication();
builder.Services.AddInfrastructure();
builder.Services.AddControllers();

var app = builder.Build();

// Configure the HTTP request pipeline.

app.UseHttpsRedirection();
app.UseAuthorization();

app.MapControllers();
app.MapHub<OrdersHub>("/hubs/orders").RequireAuthorization();

app.Run();
