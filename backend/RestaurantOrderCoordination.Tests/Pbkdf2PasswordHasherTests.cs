using RestaurantOrderCoordination.Infrastructure.Security;

namespace RestaurantOrderCoordination.Tests;

public class Pbkdf2PasswordHasherTests
{
    private readonly Pbkdf2PasswordHasher _sut = new();

    [Fact]
    public void Hash_IsNotThePassword_AndHasVersionPrefix()
    {
        var hash = _sut.Hash("secret123");

        Assert.NotEqual("secret123", hash);
        Assert.DoesNotContain("secret123", hash);
        Assert.StartsWith("v1.", hash);
    }

    [Fact]
    public void Hash_UsesRandomSalt_SoSamePasswordGivesDifferentHashes() =>
        Assert.NotEqual(_sut.Hash("secret123"), _sut.Hash("secret123"));

    [Fact]
    public void Verify_CorrectPassword_ReturnsTrue() =>
        Assert.True(_sut.Verify(_sut.Hash("secret123"), "secret123"));

    [Fact]
    public void Verify_WrongPassword_ReturnsFalse() =>
        Assert.False(_sut.Verify(_sut.Hash("secret123"), "Secret123"));

    [Theory]
    [InlineData("")]
    [InlineData("not-a-hash")]
    [InlineData("v1.abc.def.ghi")]
    [InlineData("v2.1000.AAAA.BBBB")]
    [InlineData("v1.1000.%%%.%%%")]
    public void Verify_MalformedHash_ReturnsFalse_InsteadOfThrowing(string hash) =>
        Assert.False(_sut.Verify(hash, "secret123"));
}
