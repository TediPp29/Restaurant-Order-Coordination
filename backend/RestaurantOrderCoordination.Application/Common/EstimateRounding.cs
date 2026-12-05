namespace RestaurantOrderCoordination.Application.Common;

public static class EstimateRounding
{
    /// <summary>
    /// Закръгляне нагоре до цяла минута за показване (25,1 → 26; 25,6 → 26; 25,0 → 25).
    /// Преминава през decimal, за да не се получи 26 от 25,000000000000004 заради плаваща запетая.
    /// </summary>
    public static int ToDisplayMinutes(double estimatedMinutes) =>
        (int)Math.Ceiling((decimal)estimatedMinutes);
}
