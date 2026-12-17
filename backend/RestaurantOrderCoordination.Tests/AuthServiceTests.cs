using RestaurantOrderCoordination.Application.Common;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Services;
using RestaurantOrderCoordination.Domain.Models;
using RestaurantOrderCoordination.Tests.Fakes;

namespace RestaurantOrderCoordination.Tests;

public class AuthServiceTests
{
    private readonly InMemoryStore _store = new();
    private readonly AuthService _sut;

    public AuthServiceTests() =>
        _sut = new AuthService(
            new FakeUserRepository(_store), new FakePasswordHasher(), new FakeTokenService(), new FakeUnitOfWork());

    [Fact]
    public async Task Register_CreatesCustomer_WithHashedPassword_AndToken()
    {
        var result = await _sut.RegisterAsync(new RegisterRequest("ivan.petrov", "secret123"));

        Assert.Equal(UserRole.Customer, result.Role);
        Assert.False(string.IsNullOrEmpty(result.Token));

        var stored = Assert.Single(_store.Users);
        Assert.NotEqual("secret123", stored.PasswordHash); // паролата никога не се пази в явен вид
        Assert.Equal(UserRole.Customer, stored.Role);
    }

    [Fact]
    public async Task Register_NormalizesUsernameToLowerCase()
    {
        var result = await _sut.RegisterAsync(new RegisterRequest("  Ivan.Petrov ", "secret123"));
        Assert.Equal("ivan.petrov", result.Username);
    }

    [Theory]
    [InlineData("ab")]
    [InlineData("with space")]
    [InlineData("това-е-кирилица")]
    [InlineData("this_username_is_way_too_long")]
    [InlineData("")]
    public async Task Register_InvalidUsername_IsRejected(string username) =>
        await Assert.ThrowsAsync<RequestValidationException>(() =>
            _sut.RegisterAsync(new RegisterRequest(username, "secret123")));

    [Theory]
    [InlineData("short")]
    [InlineData("1234567")]
    [InlineData("")]
    public async Task Register_ShortPassword_IsRejected(string password) =>
        await Assert.ThrowsAsync<RequestValidationException>(() =>
            _sut.RegisterAsync(new RegisterRequest("ivan", password)));

    [Fact]
    public async Task Register_DuplicateUsername_IgnoringCase_ThrowsConflict()
    {
        await _sut.RegisterAsync(new RegisterRequest("ivan", "secret123"));

        await Assert.ThrowsAsync<ConflictException>(() =>
            _sut.RegisterAsync(new RegisterRequest("IVAN", "another-pass")));
    }

    [Fact]
    public async Task Login_ValidCredentials_ReturnsToken_EvenWithDifferentCase()
    {
        await _sut.RegisterAsync(new RegisterRequest("ivan", "secret123"));

        var result = await _sut.LoginAsync(new LoginRequest("IVAN", "secret123"));

        Assert.Equal("ivan", result.Username);
        Assert.False(string.IsNullOrEmpty(result.Token));
    }

    [Fact]
    public async Task Login_WrongPasswordAndUnknownUser_GiveTheSameError()
    {
        await _sut.RegisterAsync(new RegisterRequest("ivan", "secret123"));

        var wrongPassword = await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            _sut.LoginAsync(new LoginRequest("ivan", "bad-password")));
        var unknownUser = await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            _sut.LoginAsync(new LoginRequest("nobody", "secret123")));

        Assert.Equal(wrongPassword.Message, unknownUser.Message);
    }

    [Fact]
    public async Task CreateUser_AssignsRequestedRole()
    {
        var user = await _sut.CreateUserAsync(new CreateUserRequest("chef1", "secret123", UserRole.Chef));

        Assert.Equal(UserRole.Chef, user.Role);
        Assert.Equal(UserRole.Chef, Assert.Single(_store.Users).Role);
    }
}
