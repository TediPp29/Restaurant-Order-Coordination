# Frontend-to-API examples

## Status

These examples propose a possible HTTP contract for the frontend. The API routes are not defined yet, so the paths below are examples, not working endpoints. The route names and HTTP methods should be agreed on when the API controllers are implemented.

The request and response shapes follow the order DTOs in [OrderDtos.cs](../backend/RestaurantOrderCoordination.Application/DTOs/OrderDtos.cs) and operations in [IOrderService.cs](../backend/RestaurantOrderCoordination.Application/Interfaces/IOrderService.cs).

## Development

The frontend developer will run the local frontend with the API and database in Docker:

Start the API and its database dependency from the repository root:

```powershell
docker compose up --build -d api
```

Run the frontend loclly:
```powershell
npm run dev
```

Stop the Compose API and database, while keeping their containers, with:
```powershell
docker compose stop api db
```
This means that the docker container instances can be reused wihout recreating them. Reuse with:
```powershell
docker compose start api db
```

To stop and remove the Compose containers and network, use:
```powershell
docker compose down
```
This means docker will delete the container instances and remove the private network. To recreate the containers with its network use:
```powershell
docker compose up
```

Open `http://localhost:5173`. Frontend edits use Vite's local hot reload, while API and database code run in containers. The browser calls relative `/api/...` URLs; Vite forwards them to the host-published API port. The routes below are still proposals and must be implemented by the API before these calls will return application data.

## Proposed routes

| Method | Example path | Purpose |
| --- | --- | --- |
| `GET` | `/api/orders` | List orders; optionally filter with `?status=...` |
| `GET` | `/api/orders/mine` | List the signed-in user's orders |
| `GET` | `/api/orders/{id}` | Get one order |
| `POST` | `/api/orders` | Create an order |
| `PUT` | `/api/orders/{id}` | Update an order |
| `PATCH` | `/api/orders/{id}/status` | Change an order's status |

These paths are suggestions only. The API may choose different routes or verbs.

## Interacting with the API

/api endpoint:
Use relative `/api` URLs. The Vite development proxy forwards these requests to the configured API target; the frontend should not connect directly to SQL Server.

```js
const API_BASE = '/api';

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  //..................

  return response.json();
}


//  request(`/orders${query}`);
    
//  request('/orders/mine');

//  request(`/orders/${encodeURIComponent(id)}`);

//  request('/orders', { method: 'POST', body: order });


//request(`/orders/${encodeURIComponent(id)}/status`, {
//      method: 'PATCH',
//      body: { status },
//    });
```

The API would return an `OrderDto`, including the order ID, status, estimated time, and items. The exact JSON representation of `OrderStatus` (string or number) must match the API's JSON configuration.

If these routes require authentication, the frontend will also need to send the API's agreed authentication token. Do not hard-code credentials in frontend source.

/hub endpoint

```js
import { HubConnectionBuilder } from '@microsoft/signalr';

const connection = new HubConnectionBuilder()
  .withUrl('/hubs/orders')
  .withAutomaticReconnect()
  .build();

connection.on('OrderStatusChanged', update => {
//  handler for when order status change is recieved
//  payload example:
//  {
//    "orderId": 22,
//    "status": 2,
//    "changedAt": "2026-12-10T06:40:00Z",
//    "estimatedMinutes": 12.5
//   }
});

await connection.start();
await connection.invoke('JoinOrderGroup', 2);
```