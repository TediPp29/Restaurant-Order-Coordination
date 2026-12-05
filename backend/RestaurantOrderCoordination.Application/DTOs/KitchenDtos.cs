namespace RestaurantOrderCoordination.Application.DTOs;

public record ChangeLoadRequest(int LoadLevel);
public record KitchenStateDto(int LoadLevel, int ActiveOrders, DateTime UpdatedAt);

/// <summary>Q = брой поръчки в Pending/InProgress; L = ниво на натоварване (1-3).</summary>
public record PredictionContext(int QueueCount, int LoadLevel);
