using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using RestaurantOrderCoordination.Api.Security;
using RestaurantOrderCoordination.Domain.Models;
using System.Text;

namespace RestaurantOrderCoordination.Tests;

public class JwtTokenServiceTests
{
    private const string Key = "unit-test-signing-key-0123456789-abcdefghij";

    private static JwtTokenService CreateService(string key = Key) =>
        new(Options.Create(new JwtOptions { Issuer = "issuer", Audience = "audience", ExpiresMinutes = 5, Key = key }));

    private static TokenValidationParameters Parameters(string key) => new()
    {
        ValidateIssuer = true,
        ValidIssuer = "issuer",
        ValidateAudience = true,
        ValidAudience = "audience",
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
        ValidateLifetime = true
    };

    [Fact]
    public async Task CreateToken_IsValid_AndCarriesIdNameAndRole()
    {
        var token = CreateService().CreateToken(new User { Id = 7, Username = "chef1", Role = UserRole.Chef });

        var result = await new JsonWebTokenHandler().ValidateTokenAsync(token, Parameters(Key));

        Assert.True(result.IsValid);
        var values = result.Claims.Values.Select(v => v?.ToString()).ToList();
        Assert.Contains("7", values);
        Assert.Contains("chef1", values);
        Assert.Contains("Chef", values); // същото име като в SignalR хъба: IsInRole("Chef")
    }

    [Fact]
    public async Task Token_SignedWithAnotherKey_IsRejected()
    {
        var token = CreateService().CreateToken(new User { Id = 1, Username = "x", Role = UserRole.Manager });

        var result = await new JsonWebTokenHandler().ValidateTokenAsync(
            token, Parameters("a-completely-different-key-0123456789-abcdef"));

        Assert.False(result.IsValid);
    }
}
