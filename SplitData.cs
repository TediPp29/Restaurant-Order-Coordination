using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;

string inputPath = @"C:\PredictionData\prediction_test_cases.csv";
string outputFolder = @"C:\PredictionData\SplitData";

Directory.CreateDirectory(outputFolder);

var lines = File.ReadAllLines(inputPath);

string header = lines[0];
var records = lines.Skip(1).ToList();

Random random = new Random(20261103);

for (int i = records.Count - 1; i > 0; i--)
{
    int j = random.Next(i + 1);
    (records[i], records[j]) = (records[j], records[i]);
}

int splitIndex = (int)(records.Count * 0.70);

var training = records.Take(splitIndex);
var testing = records.Skip(splitIndex);

File.WriteAllLines(
    Path.Combine(outputFolder, "training_70_percent.csv"),
    new[] { header }.Concat(training));

File.WriteAllLines(
    Path.Combine(outputFolder, "testing_30_percent.csv"),
    new[] { header }.Concat(testing));
