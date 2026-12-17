using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;

if (args.Length > 2)
    throw new ArgumentException("Usage: Evaluate [testingCsv] [outputCsv]");

var inputPath = args.Length >= 1
    ? Path.GetFullPath(args[0])
    : Path.Combine(FindRepositoryRoot(), "testing_30_percent.csv");
var outputPath = args.Length >= 2
    ? Path.GetFullPath(args[1])
    : Path.Combine(Path.GetDirectoryName(inputPath)!, "evaluation_results.csv");

if (!File.Exists(inputPath))
    throw new FileNotFoundException("Testing CSV file was not found. Run SplitData first or pass a path.", inputPath);

var lines = File.ReadAllLines(inputPath);
if (lines.Length < 2)
    throw new InvalidDataException("The testing CSV must contain a header and at least one case.");

var header = lines[0].TrimStart('\uFEFF').Split(',');
var indices = header
    .Select((name, index) => (name, index))
    .ToDictionary(item => item.name.Trim(), item => item.index, StringComparer.OrdinalIgnoreCase);

int RequiredIndex(string name) => indices.TryGetValue(name, out var index)
    ? index
    : throw new InvalidDataException($"Required column '{name}' is missing.");

var idIndex = RequiredIndex("CaseId");
var dishCountIndex = RequiredIndex("DishCount");
var dishIndices = Enumerable.Range(1, 4).Select(number => RequiredIndex($"Dish{number}Minutes")).ToArray();
var waitingIndex = RequiredIndex("WaitingOrders");
var loadIndex = RequiredIndex("KitchenLoadLevel");
var actualIndex = RequiredIndex("ActualPreparationMinutes");
var dataTypeIndex = RequiredIndex("DataType");

var resultLines = new List<string>
{
    "CaseId,DataType,ActualMinutes,OurPrediction,BaselinePrediction"
};
var errorsByType = new Dictionary<string, (double Formula, double Baseline, int Count)>(StringComparer.OrdinalIgnoreCase);

for (var lineIndex = 1; lineIndex < lines.Length; lineIndex++)
{
    if (string.IsNullOrWhiteSpace(lines[lineIndex]))
        continue;

    var columns = lines[lineIndex].Split(',');
    if (columns.Length != header.Length)
        throw new InvalidDataException(
            $"Line {lineIndex + 1} has {columns.Length} fields; expected {header.Length}.");

    var caseId = columns[idIndex].Trim();
    if (caseId.Length == 0)
        throw new InvalidDataException($"Line {lineIndex + 1} has an empty CaseId.");

    var preparationTimes = dishIndices
        .Select(index => ParseDouble(columns[index], lineIndex + 1, header[index]))
        .ToArray();
    if (preparationTimes.Any(time => time < 0))
        throw new InvalidDataException($"Line {lineIndex + 1} contains a negative preparation time.");

    var nonzeroTimes = preparationTimes.Where(time => time > 0).ToArray();
    var dishCount = ParseInt(columns[dishCountIndex], lineIndex + 1, "DishCount");
    if (dishCount is < 1 or > 4 || nonzeroTimes.Length != dishCount)
        throw new InvalidDataException(
            $"Line {lineIndex + 1}: DishCount is {dishCount}, but {nonzeroTimes.Length} preparation times are present.");

    var waitingOrders = ParseInt(columns[waitingIndex], lineIndex + 1, "WaitingOrders");
    if (waitingOrders < 0)
        throw new InvalidDataException($"Line {lineIndex + 1} contains a negative WaitingOrders value.");

    var loadLevel = ParseInt(columns[loadIndex], lineIndex + 1, "KitchenLoadLevel");
    var multiplier = loadLevel switch
    {
        1 => 1.00,
        2 => 1.20,
        3 => 1.50,
        _ => throw new InvalidDataException($"Line {lineIndex + 1}: KitchenLoadLevel must be 1, 2, or 3.")
    };

    var actual = ParseDouble(columns[actualIndex], lineIndex + 1, "ActualPreparationMinutes");
    if (actual <= 0)
        throw new InvalidDataException($"Line {lineIndex + 1} must have a positive actual preparation time.");

    var dataType = columns[dataTypeIndex].Trim();
    if (dataType.Length == 0)
        throw new InvalidDataException($"Line {lineIndex + 1} has an empty DataType.");

    var baseTime = nonzeroTimes.Max();
    var formulaPrediction = baseTime * multiplier + waitingOrders * 2.0;
    var baselinePrediction = baseTime;
    var errors = errorsByType.GetValueOrDefault(dataType);
    errorsByType[dataType] = (
        errors.Formula + Math.Abs(actual - formulaPrediction),
        errors.Baseline + Math.Abs(actual - baselinePrediction),
        errors.Count + 1);

    resultLines.Add(string.Join(
        ",",
        new[]
        {
            caseId,
            dataType,
            actual.ToString("F2", CultureInfo.InvariantCulture),
            formulaPrediction.ToString("F2", CultureInfo.InvariantCulture),
            baselinePrediction.ToString("F2", CultureInfo.InvariantCulture)
        }));
}

if (errorsByType.Count == 0)
    throw new InvalidDataException("No valid test cases were found.");

var outputDirectory = Path.GetDirectoryName(outputPath);
if (!string.IsNullOrEmpty(outputDirectory))
    Directory.CreateDirectory(outputDirectory);
File.WriteAllLines(outputPath, resultLines);

foreach (var (dataType, errors) in errorsByType.OrderBy(item => item.Key, StringComparer.OrdinalIgnoreCase))
{
    var formulaMae = errors.Formula / errors.Count;
    var baselineMae = errors.Baseline / errors.Count;
    Console.WriteLine($"{dataType} cases: {errors.Count}");
    Console.WriteLine($"Formula MAE: {formulaMae.ToString("F2", CultureInfo.InvariantCulture)} min");
    Console.WriteLine($"Baseline MAE: {baselineMae.ToString("F2", CultureInfo.InvariantCulture)} min");
    Console.WriteLine(formulaMae < baselineMae
        ? "Formula has lower MAE on this evaluation set."
        : formulaMae > baselineMae
            ? "Baseline has lower MAE on this evaluation set."
            : "Both methods have equal MAE on this evaluation set.");
    if (dataType.Contains("SYNTHETIC", StringComparison.OrdinalIgnoreCase))
        Console.WriteLine("Synthetic data only; this MAE is not evidence of real-world accuracy.");
    Console.WriteLine();
}

Console.WriteLine($"Results written to: {outputPath}");

static double ParseDouble(string value, int lineNumber, string fieldName)
{
    if (!double.TryParse(value, NumberStyles.Float, CultureInfo.InvariantCulture, out var result) ||
        !double.IsFinite(result))
        throw new InvalidDataException($"Line {lineNumber}: '{fieldName}' must be a finite number.");
    return result;
}

static int ParseInt(string value, int lineNumber, string fieldName)
{
    if (!int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var result))
        throw new InvalidDataException($"Line {lineNumber}: '{fieldName}' must be an integer.");
    return result;
}

static string FindRepositoryRoot()
{
    foreach (var start in new[] { Directory.GetCurrentDirectory(), AppContext.BaseDirectory })
    {
        for (var directory = new DirectoryInfo(start); directory is not null; directory = directory.Parent)
        {
            if (File.Exists(Path.Combine(directory.FullName, "prediction_test_cases.csv")))
                return directory.FullName;
        }
    }

    throw new DirectoryNotFoundException(
        "Could not locate prediction_test_cases.csv. Pass the input CSV path explicitly.");
}
