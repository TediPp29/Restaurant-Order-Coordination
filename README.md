# Restaurant-Order-Coordination

## Docker

Copy `.env.example` to `.env`, then run:

```sh
docker compose up --build -d
```

Frontend: `http://localhost:5173`. Api and DB are exposed for development purposes.

## Prediction data utilities

The CSV files are in data/prediction. The source dataset and all 240 cases are synthetic. For the 73 rows marked with four dishes, the original CSV did not include a fourth preparation time. `Dish4Minutes` is filled with the arithmetic mean of the three supplied times, rounded to one decimal place. This derived value is only for completing the synthetic schema; replace it with a measured value before using the data to assess a real kitchen.

Requires the .NET 10 SDK. From the repository root, regenerate the deterministic 70/30 split:

```powershell
dotnet run --project .\tools\PredictionEvaluation\SplitData\SplitData.csproj
```

Evaluate the testing set and write `evaluation_results.csv`:

```powershell
dotnet run --project .\tools\PredictionEvaluation\Evaluate\Evaluate.csproj
```

Both programs accept optional paths. `SplitData` accepts `[inputCsv] [outputDirectory]`; `Evaluate` accepts `[testingCsv] [outputCsv]`. Numeric CSV fields use `.` as the decimal separator. Results are reported by `DataType`; synthetic MAE is only a demonstration and does not establish real-world prediction accuracy.
