# Restaurant-Order-Coordination

## Docker

Copy `.env.example` to `.env`, then run:

```sh
docker compose up --build
```

Frontend: `http://localhost:5173`. API: `http://localhost:8080`. SQL Server: `localhost,1433`.

SQL Server data is kept in a Docker volume. The API does not yet have a DbContext or SQL Server provider, so it is not connected to the database yet.