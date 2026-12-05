using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.Services;

namespace RestaurantOrderCoordination.Tests;

public class ReferencePredictionServiceTests
{
    private readonly ReferencePredictionService _sut = new();

    private static double[] Times(params double[] values) => values;

    [Fact]
    public void Calculate_ArchitectureDocExample_Returns25Point6()
    {
        // Арх. проект т. 5.2.2: времена 10, 18, 12; Q = 2; L = 2 -> 18 * 1,20 + 2 * 2 = 25,6
        var result = _sut.Calculate(Times(10, 18, 12), waitingOrders: 2, kitchenLoadLevel: 2);

        Assert.Equal(25.6, result, precision: 10);
        Assert.Equal(26, EstimateRounding.ToDisplayMinutes(result));
    }

    [Theory]
    [InlineData(1, 10.0, 0, 10.0)]   // L = 1,00
    [InlineData(2, 10.0, 0, 12.0)]   // L = 1,20
    [InlineData(3, 10.0, 0, 15.0)]   // L = 1,50
    [InlineData(1, 10.0, 3, 16.0)]   // + 2 минути за всяка чакаща поръчка
    [InlineData(3, 10.0, 5, 25.0)]   // 10 * 1,5 + 10
    public void Calculate_AppliesLoadMultiplierAndQueueBonus(int load, double time, int q, double expected) =>
        Assert.Equal(expected, _sut.Calculate(Times(time), q, load), precision: 10);

    [Fact]
    public void Calculate_UsesMaximumTime_NotSum() =>
        Assert.Equal(20.0, _sut.Calculate(Times(5, 20, 8), 0, 1), precision: 10);

    [Theory]
    [InlineData(25.1, 26)]
    [InlineData(25.6, 26)]
    [InlineData(25.0, 25)]
    public void ToDisplayMinutes_RoundsUp(double value, int expected) =>
        Assert.Equal(expected, EstimateRounding.ToDisplayMinutes(value));

    [Fact]
    public void Calculate_ExactIntegerResult_IsNotRoundedUpByFloatingPointNoise()
    {
        var result = _sut.Calculate(Times(10), 5, 3); // точно 25,0
        Assert.Equal(25, EstimateRounding.ToDisplayMinutes(result));
    }

    [Fact]
    public void Calculate_EmptyTimes_Throws() =>
        Assert.Throws<ArgumentException>(() => _sut.Calculate(Times(), 0, 1));

    [Theory]
    [InlineData(0.0)]
    [InlineData(-5.0)]
    [InlineData(double.NaN)]
    public void Calculate_InvalidTime_Throws(double time) =>
        Assert.Throws<ArgumentOutOfRangeException>(() => _sut.Calculate(Times(time), 0, 1));

    [Fact]
    public void Calculate_NegativeQueue_Throws() =>
        Assert.Throws<ArgumentOutOfRangeException>(() => _sut.Calculate(Times(10), -1, 1));

    [Theory]
    [InlineData(0)]
    [InlineData(4)]
    public void Calculate_LoadOutsideRange_Throws(int load) =>
        Assert.Throws<ArgumentOutOfRangeException>(() => _sut.Calculate(Times(10), 0, load));
}
