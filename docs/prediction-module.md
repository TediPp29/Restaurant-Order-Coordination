# Prediction module

`PredictionService` implements the approved deterministic estimate:

```text
T = max(preparation times) × load multiplier + 2 × waiting orders
```

Load levels use multipliers 1.00, 1.20, and 1.50. The service returns the unrounded estimate and its components in `PredictionResult`; display rounding remains in the application layer.

The module is a .NET 10 class library. `RestaurantOrderCoordination.Application` references it and uses `PredictionServiceAdapter` to implement the existing `IPredictionService` contract. The adapter is registered through application dependency injection.

`BaselinePredictionService` returns the maximum dish preparation time without queue or load adjustments. It is intended for comparison and is not registered as the production prediction service.
