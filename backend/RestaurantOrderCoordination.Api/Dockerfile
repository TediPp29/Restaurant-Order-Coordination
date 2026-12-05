FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /app
COPY backend/ .
RUN dotnet publish RestaurantOrderCoordination.Api/RestaurantOrderCoordination.Api.csproj -c Release -o out

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
COPY --from=build /app/out .
ENTRYPOINT ["dotnet", "RestaurantOrderCoordination.Api.dll"]