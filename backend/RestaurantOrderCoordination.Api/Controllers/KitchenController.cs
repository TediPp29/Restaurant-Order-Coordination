using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RestaurantOrderCoordination.Api.Security;
using RestaurantOrderCoordination.Application.DTOs;
using RestaurantOrderCoordination.Application.Interfaces;

namespace RestaurantOrderCoordination.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.Staff)]
[Route("api/kitchen")]
public class KitchenController : ControllerBase
{
    private readonly IKitchenService _kitchen;
    public KitchenController(IKitchenService kitchen) => _kitchen = kitchen;

    /// <summary>Ниво на натоварване и брой активни поръчки (Q). Служи и за ресинхронизация след прекъсване на SignalR.</summary>
    [HttpGet("state")]
    public async Task<ActionResult<KitchenStateDto>> GetState(CancellationToken ct) =>
        Ok(await _kitchen.GetStateAsync(ct));

    /// <summary>Промяна на натоварването (1-3) и преизчисляване на прогнозите.</summary>
    [Authorize(Roles = Roles.KitchenControl)]
    [HttpPut("load")]
    public async Task<ActionResult<KitchenStateDto>> SetLoad(ChangeLoadRequest request, CancellationToken ct) =>
        Ok(await _kitchen.SetLoadLevelAsync(request.LoadLevel, User.ToActor(), ct));
}
