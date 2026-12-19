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

    [Fact]
    public async Task GetUsers_ReturnsOnlyNotDeleted_OrderedByRoleThenName()
    {
        await _sut.CreateUserAsync(new CreateUserRequest("waiter2", "secret123", UserRole.Waiter));
        await _sut.CreateUserAsync(new CreateUserRequest("table-1", "secret123", UserRole.Customer));
        await _sut.CreateUserAsync(new CreateUserRequest("chef1", "secret123", UserRole.Chef));
        await _sut.CreateUserAsync(new CreateUserRequest("waiter1", "secret123", UserRole.Waiter));
        var gone = await _sut.CreateUserAsync(new CreateUserRequest("left", "secret123", UserRole.Waiter));
        var boss = await _sut.CreateUserAsync(new CreateUserRequest("boss", "secret123", UserRole.Manager));
        await _sut.DeleteUserAsync(gone.Id, new Actor(boss.Id, UserRole.Manager));

        var users = await _sut.GetUsersAsync();

        Assert.Equal(new[] { "chef1", "table-1", "boss", "waiter1", "waiter2" }, users.Select(u => u.Username));
    }

    [Fact]
    public async Task DeleteUser_MarksProfileDeleted_ButKeepsTheRow()
    {
        var boss = await _sut.CreateUserAsync(new CreateUserRequest("boss", "secret123", UserRole.Manager));
        var waiter = await _sut.CreateUserAsync(new CreateUserRequest("waiter1", "secret123", UserRole.Waiter));

        await _sut.DeleteUserAsync(waiter.Id, new Actor(boss.Id, UserRole.Manager));

        var stored = _store.Users.Single(u => u.Id == waiter.Id); // редът остава заради историята на поръчките
        Assert.True(stored.IsDeleted);
        Assert.Equal($"deleted-{waiter.Id}", stored.Username);
    }

    [Fact]
    public async Task DeleteUser_OwnProfile_ThrowsConflict()
    {
        var boss = await _sut.CreateUserAsync(new CreateUserRequest("boss", "secret123", UserRole.Manager));

        await Assert.ThrowsAsync<ConflictException>(() =>
            _sut.DeleteUserAsync(boss.Id, new Actor(boss.Id, UserRole.Manager)));

        Assert.False(_store.Users.Single().IsDeleted);
    }

    [Fact]
    public async Task DeleteUser_UnknownOrAlreadyDeleted_ThrowsNotFound()
    {
        var boss = await _sut.CreateUserAsync(new CreateUserRequest("boss", "secret123", UserRole.Manager));
        var table = await _sut.CreateUserAsync(new CreateUserRequest("table-5", "secret123", UserRole.Customer));
        var actor = new Actor(boss.Id, UserRole.Manager);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.DeleteUserAsync(999, actor));

        await _sut.DeleteUserAsync(table.Id, actor);
        await Assert.ThrowsAsync<NotFoundException>(() => _sut.DeleteUserAsync(table.Id, actor));
    }

    [Fact]
    public async Task Login_DeletedUser_IsRejected()
    {
        var boss = await _sut.CreateUserAsync(new CreateUserRequest("boss", "secret123", UserRole.Manager));
        var waiter = await _sut.CreateUserAsync(new CreateUserRequest("waiter1", "secret123", UserRole.Waiter));
        await _sut.DeleteUserAsync(waiter.Id, new Actor(boss.Id, UserRole.Manager));

        // и със старото име, и с новото вътрешно име
        await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            _sut.LoginAsync(new LoginRequest("waiter1", "secret123")));
        await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            _sut.LoginAsync(new LoginRequest($"deleted-{waiter.Id}", "secret123")));
    }

    [Fact]
    public async Task CreateUser_NameOfDeletedProfile_CanBeUsedAgain()
    {
        var boss = await _sut.CreateUserAsync(new CreateUserRequest("boss", "secret123", UserRole.Manager));
        var table = await _sut.CreateUserAsync(new CreateUserRequest("table-5", "secret123", UserRole.Customer));
        await _sut.DeleteUserAsync(table.Id, new Actor(boss.Id, UserRole.Manager));

        var again = await _sut.CreateUserAsync(new CreateUserRequest("table-5", "another-pass", UserRole.Customer));

        Assert.Equal("table-5", again.Username);
        Assert.NotEqual(table.Id, again.Id);
    }
}
