using System;
using System.IO;
using System.Linq;

if (args.Length > 2)
    throw new ArgumentException("Usage: SplitData [inputCsv] [outputDirectory]");

var inputPath = args.Length >= 1
    ? Path.GetFullPath(args[0])
    : Path.Combine(FindPredictionDataDirectory(), "prediction_test_cases.csv");
var outputDirectory = args.Length >= 2
    ? Path.GetFullPath(args[1])
    : Path.GetDirectoryName(inputPath)!;

if (!File.Exists(inputPath))
    throw new FileNotFoundException("Input CSV file was not found.", inputPath);

var lines = File.ReadAllLines(inputPath);
if (lines.Length < 2)
    throw new InvalidDataException("The input CSV must contain a header and at least one case.");

var header = lines[0];
var records = lines.Skip(1).Where(line => !string.IsNullOrWhiteSpace(line)).ToList();
if (records.Count == 0)
    throw new InvalidDataException("The input CSV contains no test cases.");

var random = new Random(20261103);
for (var index = records.Count - 1; index > 0; index--)
{
    var otherIndex = random.Next(index + 1);
    (records[index], records[otherIndex]) = (records[otherIndex], records[index]);
}

var splitIndex = (int)(records.Count * 0.70);
if (splitIndex == 0 || splitIndex == records.Count)
    throw new InvalidDataException("The dataset is too small to create both training and testing sets.");

Directory.CreateDirectory(outputDirectory);
File.WriteAllLines(
    Path.Combine(outputDirectory, "training_70_percent.csv"),
    new[] { header }.Concat(records.Take(splitIndex)));
File.WriteAllLines(
    Path.Combine(outputDirectory, "testing_30_percent.csv"),
    new[] { header }.Concat(records.Skip(splitIndex)));

Console.WriteLine($"Cases: {records.Count}");
Console.WriteLine($"Training cases: {splitIndex}");
Console.WriteLine($"Testing cases: {records.Count - splitIndex}");
Console.WriteLine($"Output directory: {outputDirectory}");

static string FindPredictionDataDirectory()
{
    foreach (var start in new[] { Directory.GetCurrentDirectory(), AppContext.BaseDirectory })
    {
        for (var directory = new DirectoryInfo(start); directory is not null; directory = directory.Parent)
        {
            if (File.Exists(Path.Combine(directory.FullName, "data", "prediction", "prediction_test_cases.csv")))
                return Path.Combine(directory.FullName, "data", "prediction");
        }
    }

    throw new DirectoryNotFoundException(
        "Could not locate data/prediction/prediction_test_cases.csv. Pass the input CSV path as the first argument.");
}
