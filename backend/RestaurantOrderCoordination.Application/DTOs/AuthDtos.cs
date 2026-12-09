using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.DTOs;

public record RegisterRequest(string Username, string Password);
public record LoginRequest(string Username, string Password);
public record CreateUserRequest(string Username, string Password, UserRole Role);
public record AuthResponse(string Token, int UserId, string Username, UserRole Role);
public record UserDto(int Id, string Username, UserRole Role);
