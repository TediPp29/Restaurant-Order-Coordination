FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /app
COPY backend/ .
RUN dotnet publish RestaurantOrderCoordination.Api/RestaurantOrderCoordination.Api.csproj -c Release -o out

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
# Configure ASP.NET Core to listen on port 8080 inside the container.
ENV ASPNETCORE_HTTP_PORTS=8080
COPY --from=build /app/out .
ENTRYPOINT ["dotnet", "RestaurantOrderCoordination.Api.dll"]