# How the database works with Docker during development

## What Docker Compose provides (docker compose command)

The `db` service runs SQL Server 2022 Developer in a container. Compose supplies the SA password from the root `.env` file(copy .env.example, rename to .env and put password there) and stores SQL Server's data in the named `sqlserver_data` volume.

## Running the whole stack in Docker

From the repository root:

```powershell
docker compose up --build -d
```

The intended request path is:

```text
Browser -> frontend on localhost:5173 -> API container -> SQL Server at db:1433
```

The browser calls the frontend's `/api/...` paths. Vite proxies them to the API container. The API then uses its connection string to read or write data in SQL Server. The browser never connects directly to the database.

## Where the connection string is configured

When the API runs in Docker, the connection string is set on the `api` service at [`docker-compose.yml`, line 9](../docker-compose.yml#L9):

```yaml
ConnectionStrings__DefaultConnection: "Server=db,1433;Database=RestaurantOrderCoordination;User Id=sa;Password=${MSSQL_SA_PASSWORD};Encrypt=True;TrustServerCertificate=True"
```
Containers on the Compose network address the database by service name, so the API's connection string uses `Server=db,1433`. 

The SqlServer container recieves the password from the .env file:[`docker-compose.yml`, line 29](../docker-compose.yml#L29):
```yaml
      MSSQL_SA_PASSWORD: ${MSSQL_SA_PASSWORD:?set MSSQL_SA_PASSWORD in .env file}
```

Replace the placeholder in .env.example locally; do not commit the password. User Secrets are stored outside the repository, so there is no project file or source line containing this host-run connection string.


## Developing with the database in Docker

You can keep SQL Server in Docker and run the API directly on your computer. Edits generally require rebuilding or restarting containers. Running the API and frontend locally makes debugging easier.

When the API runs directly on the host, Compose does not supply that setting. The current [`launchSettings.json`](../backend/RestaurantOrderCoordination.Api/Properties/launchSettings.json) sets the environment and API URLs, but does not contain a connection string. Store a host-based connection string in .NET User Secrets. From the repository root, initialize secrets and set the connection string:

```powershell
dotnet user-secrets init --project backend\RestaurantOrderCoordination.Api
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1433;Database=RestaurantOrderCoordination;User Id=sa;Password=REPLACE_WITH_YOUR_PASSWORD;Encrypt=True;TrustServerCertificate=True" --project backend\RestaurantOrderCoordination.Api
```

Start only the database.

```powershell
docker compose up -d db
```
Stop only the database container and keeps the container, network, and data. Resume it with docker compose start db.

```powershell
docker compose stop db 
```
Stop and remove all containers in the Compose project and its default network. It keeps named volumes, including sqlserver_data in docker-compose.yml, so the database files remain. A later docker compose up recreates the containers and reuses the volume.

```powershell
docker compose down
```
For the API running on the host, use the User Secrets connection string above. Start the API with `dotnet run`; it can connect through the published port. The frontend can run with `npm run dev`, using the Vite config's local API fallback.

If both the API and database run in Compose, keep `Server=db,1433`; `localhost` inside the API container would refer to the API container itself.

## Data lifetime

The named volume keeps database files when containers stop or are recreated. Removing containers normally does not remove that volume. Removing the volume deletes the stored database data, so do that only when you intend to reset the local database.
