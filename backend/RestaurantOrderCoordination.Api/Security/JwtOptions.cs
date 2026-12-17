namespace RestaurantOrderCoordination.Api.Security;

public class JwtOptions
{
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int ExpiresMinutes { get; set; } = 480;

    /// <summary>Таен ключ (минимум 32 символа). Задава се през user-secrets, никога в Git.</summary>
    public string Key { get; set; } = string.Empty;
}
