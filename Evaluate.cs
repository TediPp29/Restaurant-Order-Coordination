
using System;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Collections.Generic;

string inputPath =
    @"C:\PredictionData\splitData\testing_30_percent.csv";

string outputPath =
    @"C:\PredictionData\splitData\evaluation_results.csv";

var lines = File.ReadAllLines(inputPath);

var header = lines[0].Split(',');

int Index(string name) =>
    Array.IndexOf(header, name);

int dish1Index = Index("Dish1Minutes");
int dish2Index = Index("Dish2Minutes");
int dish3Index = Index("Dish3Minutes");
int waitingIndex = Index("WaitingOrders");
int loadIndex = Index("KitchenLoadLevel");
int actualIndex = Index("ActualPreparationMinutes");

if (new[] { dish1Index, dish2Index, dish3Index,
            waitingIndex, loadIndex, actualIndex }.Any(x => x < 0))
{
    throw new Exception("Missing col");
}

double Parse(string value) =>
    double.Parse(value, CultureInfo.InvariantCulture);

var results = new List<string>
{
    "CaseId,ActualMinutes,OurPrediction,BaselinePrediction"
};

double totalErrorOur = 0;
double totalErrorBaseline = 0;
int count = 0;

foreach (var line in lines.Skip(1))
{
    var columns = line.Split(',');

    var preparationTimes = new[]
    {
        Parse(columns[dish1Index]),
        Parse(columns[dish2Index]),
        Parse(columns[dish3Index])
    }.Where(x => x > 0).ToArray();

    if (preparationTimes.Length == 0)
        continue;

    double actual = Parse(columns[actualIndex]);
    int waiting = int.Parse(columns[waitingIndex]);
    int load = int.Parse(columns[loadIndex]);

    double maxPreparation = preparationTimes.Max();

    double multiplier = load switch
    {
        1 => 1.00,
        2 => 1.20,
        3 => 1.50,
        _ => throw new Exception("Wrong Kitchen Load Level.")
    };

    double ourPrediction =
        maxPreparation * multiplier + waiting * 2;

    double baselinePrediction = maxPreparation;

    totalErrorOur += Math.Abs(actual - ourPrediction);
    totalErrorBaseline += Math.Abs(actual - baselinePrediction);

    results.Add(
        $"{columns[0]},{actual:F2},{ourPrediction:F2},{baselinePrediction:F2}");

    count++;
}

double maeOur = totalErrorOur / count;
double maeBaseline = totalErrorBaseline / count;

File.WriteAllLines(outputPath, results);

Console.WriteLine($"Count test cases: {count}");
Console.WriteLine($"MAE our: {maeOur:F2} min");
Console.WriteLine($"MAE Baseline: {maeBaseline:F2} min");

Console.WriteLine();

if (maeOur < maeBaseline)
    Console.WriteLine("Our is better");
else if (maeOur > maeBaseline)
    Console.WriteLine("Baseline is better");
else
    Console.WriteLine("Equal MAE.");

