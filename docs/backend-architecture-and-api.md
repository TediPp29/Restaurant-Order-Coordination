# Сървърна част: архитектура, база данни и API

Основа: Архитектурен проект v1.2 (21.11.2026). Този документ описва как е реализирана сървърната част в `backend/`
и какво трябва да знаят останалите членове на екипа, за да се свържат с нея.

## 1. Слоеве

| Проект | Отговорности | Зависи от |
|---|---|---|
| `RestaurantOrderCoordination.Domain` | Модели (`Domain/Models`), статуси и роли, правила за преходи (`Domain/Rules`) | – |
| `RestaurantOrderCoordination.Application` | Интерфейси (`Interfaces`), DTO (`DTOs`), услуги (`Services`): меню, поръчки, кухня, прогноза, автентикация | Domain |
| `RestaurantOrderCoordination.Infrastructure` | EF Core `AppDbContext`, repositories, `UnitOfWork`, хеширане на пароли, начални данни | Application, Domain |
| `RestaurantOrderCoordination.Api` | Контролери, JWT, обработка на грешки, конфигурация | Application, Infrastructure |
| `RestaurantOrderCoordination.Tests` | xUnit тестове | всички |

Поток на заявка: контролер → услуга (Application) → интерфейс на repository → EF Core → SQL Server.
След успешен запис услугата вика `INotificationService` (точката за SignalR).

## 2. Релационен модел

```mermaid
erDiagram
    Users ||--o{ Orders : "създава"
    Orders ||--|{ OrderItems : "съдържа"
    Dishes ||--o{ OrderItems : "в позиции"
    Orders ||--o{ OrderStatusHistory : "история"
    Users ||--o{ OrderStatusHistory : "променил"

    Users {
        int Id PK
        string Username UK "3-24 символа, малки букви"
        string PasswordHash "PBKDF2 със сол"
        string Role "Customer|Waiter|Chef|Manager"
    }
    Dishes {
        int Id PK
        string Name
        string Description
        int PreparationTimeMinutes "CHECK > 0"
        decimal Price "CHECK >= 0"
        bool IsAvailable
        string ImageUrl
        string ExternalId "TheMealDB idMeal, уникален ако не е null"
    }
    Orders {
        int Id PK
        int UserId FK
        int TableNumber "nullable"
        datetime CreatedAt
        string Status "New|Pending|InProgress|Completed|Cancelled"
        float EstimatedMinutes "вътрешна, дробна"
        rowversion RowVersion
    }
    OrderItems {
        int Id PK
        int OrderId FK
        int DishId FK
        int Quantity "CHECK > 0"
        string DishNameSnapshot
        int PreparationTimeSnapshot
    }
    OrderStatusHistory {
        int Id PK
        int OrderId FK
        string OldStatus "null при създаване"
        string NewStatus
        datetime ChangedAt
        int ChangedBy FK
    }
    KitchenState {
        int Id PK "винаги 1"
        int LoadLevel "CHECK 1..3"
        datetime UpdatedAt
    }
```

Цялост на данните: уникални `Username` и `ExternalId`; check ограничения; `Restrict` към `Dishes` и `Users`
(ястие от историческа поръчка не се изтрива, а се деактивира); каскадно изтриване само на позиции и история
заедно с поръчката; `rowversion` върху `Orders` (при конкурентна промяна API връща 409). Поръчката, позициите,
историята и преизчислените прогнози се записват в **една транзакция**. Позициите пазят снимка на името и
времето на ястието, затова редакция на ястие не променя старите поръчки.

## 3. Жизнен цикъл и права

```mermaid
stateDiagram-v2
    [*] --> New: клиент създава
    [*] --> Pending: служител създава
    New --> Pending
    New --> Cancelled
    Pending --> InProgress
    Pending --> Cancelled
    InProgress --> Completed
    InProgress --> Cancelled
    Completed --> [*]
    Cancelled --> [*]
```

В опашката Q участват само `Pending` и `InProgress`.

| Преход | Customer (своя) | Waiter | Chef | Manager |
|---|---|---|---|---|
| New → Pending | – | ✔ | – | ✔ |
| New → Cancelled | ✔ | ✔ | – | ✔ |
| Pending → InProgress | – | – | ✔ | ✔ |
| Pending → Cancelled | – | ✔ | – | ✔ |
| InProgress → Completed | – | – | ✔ | ✔ |
| InProgress → Cancelled | – | – | – | ✔ |

Недопустим преход → **409**. Допустим преход без право за ролята → **403**.

## 4. REST договор

Всички маршрути изискват `Authorization: Bearer <JWT>`, освен `register` и `login`. Статусите и ролите са **текст**.
Грешките са `ProblemDetails` (`status`, `title`, `detail`).

| Метод и маршрут | Роли | Описание |
|---|---|---|
| `POST /api/auth/register` | всички | `{ username, password }` → нов клиент и токен |
| `POST /api/auth/login` | всички | `{ username, password }` → `{ token, userId, username, role }` |
| `GET /api/dishes?search=` | всеки удостоверен | Активни ястия |
| `GET /api/dishes/{id}` | всеки удостоверен | Детайли; деактивирани виждат само служители |
| `POST /api/orders` | всеки удостоверен | Създаване (клиент → `New`, служител → `Pending`) |
| `PUT /api/orders/{id}` | Waiter, Manager; Customer – своя `New` | Редакция на маса и позиции (само `New`/`Pending`) |
| `GET /api/orders/{id}` | собственик или служител | Детайли |
| `GET /api/orders?status=` | Waiter, Chef, Manager | Списък за обработка |
| `GET /api/orders/mine` | всеки удостоверен | Моите поръчки |
| `PATCH /api/orders/{id}/status` | по таблицата в т. 3 | `{ "status": "InProgress" }` |
| `GET /api/kitchen/state` | Waiter, Chef, Manager | `{ loadLevel, activeOrders, updatedAt }` – и за ресинхронизация след прекъсване на SignalR |
| `PUT /api/kitchen/load` | Chef, Manager | `{ "loadLevel": 1..3 }` → преизчислява прогнозите |
| `GET /api/admin/dishes` | Manager | Всички ястия, и деактивирани |
| `POST /api/admin/dishes` | Manager | Ново ястие |
| `PUT /api/admin/dishes/{id}` | Manager | Редакция/деактивиране (`isAvailable: false`) |
| `POST /api/admin/users` | Manager | Създаване на профил: `{ username, password, role }` (служител или клиентски профил на маса) |
| `GET /api/admin/users` | Manager | Всички профили `[{ id, username, role }]`, подредени по роля и име (без изтритите) |
| `DELETE /api/admin/users/{id}` | Manager | Изтриване на профил (напуснал служител, премахната маса) → `204`. `404` – няма такъв или вече е изтрит, `409` – собственият профил |

Кодове: 400 невалиден вход · 401 няма/невалиден токен · 403 недостатъчни права · 404 липсва ресурс ·
409 конфликт, недопустим преход или конкурентна промяна · 500 вътрешна грешка.

Пример – `POST /api/orders` (сервитьор):

```json
{ "tableNumber": 5, "items": [ { "dishId": 1, "quantity": 2 }, { "dishId": 6, "quantity": 1 } ] }
```

Отговор `201`:

```json
{
  "id": 42, "userId": 2, "tableNumber": 5, "createdAt": "2026-12-05T11:40:00",
  "status": "Pending", "estimatedMinutes": 25.6, "estimatedMinutesDisplay": 26,
  "items": [ { "dishId": 1, "dishName": "Шопска салата", "quantity": 2, "preparationTimeMinutes": 5 },
             { "dishId": 6, "dishName": "Мусака", "quantity": 1, "preparationTimeMinutes": 25 } ]
}
```

Клиентът **не** изпраща времена, Q, L или потребител: сървърът ги взема от базата и от токена. В интерфейса се
показва `estimatedMinutesDisplay` (закръглено нагоре).

## 5. Прогноза (арх. проект т. 5.2)

`T = max(t₁…tₙ) × L + 2 × Q`; L: ниво 1 → 1,00; 2 → 1,20; 3 → 1,50. Количеството не умножава времето.
Q за конкретна поръчка = броят на *другите* поръчки в `Pending`/`InProgress`.

Контрактът е `IPredictionService.Calculate(times, waitingOrders, loadLevel)`. До интегрирането на модула на
Човек 4 работи `ReferencePredictionService` (смята с `decimal`, за да не дава 26 вместо 25 заради плаваща запетая).

Преизчисляване (`KitchenService.RecalculateActiveOrdersAsync`) става в същата транзакция при: нова поръчка,
промяна на състава, промяна на статус и промяна на натоварването.

## 6. Връзки с частите на колегите

| Част | Как се свързва със сървърната част |
|---|---|
| **SignalR (Човек 3)** | Използваме неговия `INotificationService` (`Application/Interfaces`) без промени. След запис викаме `PublishOrderUpdatedAsync(orderId, status, estimatedMinutes)`. Реализацията му (`NotificationService`) е регистрирана от `AddApplication()`. Токенът за хъба се приема и като `?access_token=` за пътища `/hubs/...`. Ролите в токена са `Customer/Waiter/Chef/Manager`, същите като в `OrdersHub`. |
| **TheMealDB (Човек 3)** | `Domain.Models.Dish` е готов: `Name`, `Description`, `ImageUrl`, `ExternalId` (= `idMeal`), а `PreparationTimeMinutes` и `Price` са наши. Импортът може да ползва `IMenuService.CreateDishAsync(new SaveDishRequest(...ExternalId...))`: повторен импорт на същото ястие дава 409. |
| **Прогноза (Човек 4)** | Реализира `IPredictionService` или използва адаптер (виж `backend/README.md`). Входът е същият като на `OrderPredictionInput`. |
| **Фронтенд (Човек 2)** | Вход: `POST /api/auth/login` с `username` и `password`. Полето „код на ресторант“ не се използва (системата е за един ресторант). Регистрацията създава клиент. Токенът се праща като `Authorization: Bearer`. |

## 7. Решения и отклонения от арх. проект v1.2

1. **Роли:** документът говори за клиент/служител/администратор, а заданието за сервитьор/готвач/управител.
   Реализирани са `Customer`, `Waiter`, `Chef`, `Manager`; управителят прави и административните операции.
2. **Вход с потребителско име** (не с имейл), по правилата на фронтенда: 3–24 латински букви, цифри, `.`, `_`, `-`.
3. **Начален статус:** клиентска поръчка е `New`; въведена от служител е веднага `Pending`.
4. **Пет статуса** според документа. Статус `Ready` няма; ако екипът го поиска, трябва да се обнови документът,
   правилата в `OrderStatusRules` и тестовете.
5. **Допълнителни полета:** `Orders.TableNumber`, `Dishes.Price`, `Dishes.ExternalId`.
6. **Допълнителни маршрути** извън таблицата в арх. проекта: `auth/*`, `orders/mine`, `PUT orders/{id}`, `kitchen/*`,
   `admin/users`.
7. **Време за подготовка** е цяло число минути. Прогнозата е `double`, както във входа на модула на Човек 4.
8. **Отказана поръчка** губи прогнозата си (`null`).
9. **Автентикация:** JWT (HS256) и пароли с PBKDF2-SHA256 (210 000 итерации, сол). Ключът и паролите са в user-secrets.
10. **Изтриване на профили:** поръчките и историята на статусите сочат към потребителя (`Restrict`), затова редът
    не се трие физически. Полето `Users.IsDeleted` става `true`, а името се сменя на `deleted-{id}`, за да може
    ново име (например на нова маса) да се използва пак. Изтритият профил не може да влиза и не излиза в списъка.
    Вече издаден токен важи до изтичането си (8 часа). Собственият профил не може да се изтрие.
