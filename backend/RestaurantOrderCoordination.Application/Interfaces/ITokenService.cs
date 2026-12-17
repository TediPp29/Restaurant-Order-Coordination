using RestaurantOrderCoordination.Domain.Models;

namespace RestaurantOrderCoordination.Application.Interfaces;

public interface ITokenService
{
    string CreateToken(User user);
}
