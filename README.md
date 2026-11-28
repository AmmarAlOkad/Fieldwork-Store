# Fieldwork Store

A full-stack ecommerce storefront built with **Spring Boot 4**, **Spring Security**, **JPA**, **MySQL**, **Thymeleaf**, **Vanilla JavaScript**, and **Stripe**.

The application includes a bilingual storefront, persistent shopping carts, JWT authentication, role-based administration, order history, and hosted Stripe Checkout.

## Screenshots

### Storefront

![Fieldwork Store landing page](1LandPage.png)

### Cart and Checkout

![Cart and paid checkout flow](2CartPaid.png)

## Features

- Responsive shopping catalog with search, category filtering, and sorting
- English and Arabic interface with right-to-left layout support
- Persistent cart managed through the browser and REST API
- Account registration, login, logout, refresh tokens, and password changes
- JWT access and refresh authentication with HTTP-only refresh cookies
- Spring Security route protection and `ADMIN` / `USER` roles
- Product CRUD restricted to administrators
- Order creation and order history
- Stripe hosted Checkout and Stripe webhook processing
- Flyway database migrations and sample product data
- OpenAPI / Swagger UI documentation
- Spring Boot Actuator health and operational endpoints

## Technology Stack

| Layer | Technology |
|---|---|
| Language | Java 17 |
| Backend | Spring Boot 4.2.0, Spring MVC |
| Security | Spring Security, JWT (JJWT) |
| Data | Spring Data JPA, Hibernate, Flyway |
| Database | MySQL |
| Frontend | HTML, CSS, Vanilla JavaScript |
| Templates | Thymeleaf |
| Payments | Stripe Java SDK |
| API docs | Springdoc OpenAPI |
| Build tool | Maven |

## Quick Start

### Requirements

- Java 17 or newer
- Maven 3.9+ or the included Maven Wrapper
- MySQL 8+
- A Stripe account for checkout testing

### 1. Clone the project

```bash
git clone <your-repository-url>
cd "Spring Store"
```

### 2. Create MySQL and configure environment variables

Create a `.env` file in the project root. Never commit real secrets.

```dotenv
JWT_SECRET=replace-with-a-long-random-secret
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET_KEY=whsec_replace_me
DATABASE_PASSWORD=replace-with-your-mysql-password
```

The development configuration uses:

- Database: `store_api`
- Host: `localhost:3306`
- Username: `root`
- Password: `MyPassword!` in the default configuration

Update the values in `src/main/resources/application-dev.yaml` if your MySQL credentials differ.

### 3. Start MySQL

Create or let the application create the database automatically:

```sql
CREATE DATABASE IF NOT EXISTS store_api;
```

Flyway will run the migrations in `src/main/resources/db/migration/` when the application starts.

### 4. Run the application

**Windows**

```powershell
.\mvnw.cmd spring-boot:run
```

**macOS / Linux**

```bash
./mvnw spring-boot:run
```

Open the storefront at:

**http://localhost:8080**

## Configuration

The active profile is `dev` by default. Main settings live in:

- `src/main/resources/application.yaml`
- `src/main/resources/application-dev.yaml`
- `src/main/resources/application-prod.yaml`

| Environment variable | Purpose |
|---|---|
| `JWT_SECRET` | Signs and verifies JWT access and refresh tokens |
| `STRIPE_SECRET_KEY` | Authenticates Stripe API requests |
| `STRIPE_WEBHOOK_SECRET_KEY` | Verifies Stripe webhook signatures |
| `DATABASE_PASSWORD` | MySQL password used by the development configuration |
| `SPRING_DATASOURCE_URL` | Production database JDBC URL |

JWT lifetimes are 15 minutes for access tokens and 7 days for refresh tokens.

The production profile is intended for a deployed database. Set `SPRING_DATASOURCE_URL` and rotate every secret before deployment.

## Development URLs

| Service | URL |
|---|---|
| Storefront | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| Actuator health | http://localhost:8080/actuator/health |

## REST API

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/auth/login` | Public |
| `POST` | `/auth/refresh` | Public |
| `GET` | `/auth/me` | Authenticated |

### Users

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/users` | Authenticated |
| `GET` | `/users/{id}` | Authenticated |
| `POST` | `/users` | Public registration |
| `PUT` | `/users/{id}` | Authenticated |
| `DELETE` | `/users/{id}` | Authenticated |
| `POST` | `/users/{id}/change-password` | Authenticated |

### Products

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/products` | Public |
| `GET` | `/products/{id}` | Public |
| `POST` | `/products` | `ADMIN` |
| `PUT` | `/products/{id}` | `ADMIN` |
| `DELETE` | `/products/{id}` | `ADMIN` |

Products support filtering with `categoryId` and support the standard pagination-style API parameters configured by the application.

### Carts

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/carts` | Public |
| `POST` | `/carts/{cartId}/items` | Public |
| `GET` | `/carts/{cartId}` | Public |
| `PUT` | `/carts/{cartId}/items/{productId}` | Public |
| `DELETE` | `/carts/{cartId}/items/{productId}` | Public |
| `DELETE` | `/carts/{cartId}/items` | Public |

### Orders and Checkout

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/orders` | Authenticated |
| `GET` | `/orders/{orderId}` | Authenticated |
| `POST` | `/checkout` | Authenticated |
| `POST` | `/checkout/webhook` | Stripe |

## Authentication

The frontend stores the short-lived access token in memory and uses a refresh-token cookie for session recovery. Send an access token to protected endpoints using the Authorization header:

```http
Authorization: Bearer <access-token>
```

The `/auth/login` and `/auth/refresh` endpoints are public. Administrative endpoints require the `ADMIN` role.

## Stripe Checkout

Stripe Checkout requires:

1. Valid Stripe test keys in `.env`
2. A Stripe Checkout session created by `/checkout`
3. A reachable webhook for `/checkout/webhook`

For local webhook testing, install and authenticate the Stripe CLI, keep this listener running in a separate terminal, and run:

```bash
stripe listen --all-snapshot --forward-to http://localhost:8080/checkout/webhook
```

Copy the webhook signing secret printed by the Stripe CLI into `STRIPE_WEBHOOK_SECRET_KEY`.

Use Stripe test card data only. Do not use live keys or real card data during development.

## Database and Migrations

The database schema is managed with Flyway. Migration files are stored at:

```text
src/main/resources/db/migration/
```

The migration history creates and extends:

- Users and addresses
- Profiles and roles
- Categories and products
- Shopping carts and cart items
- Orders and order items
- Sample product and category data

Flyway runs automatically on application startup. Do not edit an applied migration; add a new versioned migration for schema changes.

## Project Structure

```text
src/main/java/com/codewithmosh/store/
├── admin/       Admin-only endpoints
├── auth/        Authentication, JWT, and security
├── carts/       Cart entities, services, and REST API
├── common/      Shared exceptions and security infrastructure
├── orders/      Orders and order history
├── payments/    Stripe checkout and webhook handling
├── products/    Product and category management
├── users/       Users, addresses, profiles, and roles
└── StoreApplication.java

src/main/resources/
├── db/migration/  Flyway SQL migrations
├── static/        Browser JavaScript, CSS, and index page
├── templates/     Thymeleaf templates
└── application*.yaml
```

## Testing

Run the test suite:

**Windows**

```powershell
.\mvnw.cmd test
```

**macOS / Linux**

```bash
./mvnw test
```

Create database-backed tests with an isolated test datasource or Testcontainers rather than using production credentials.

## Build

Create an executable JAR:

```bash
./mvnw clean package
```

Windows:

```powershell
.\mvnw.cmd clean package
```

The generated JAR is written to `target/store-1.0.0.jar`.

Run it with:

```bash
java -jar target/store-1.0.0.jar
```

## Common Problems

### Application cannot connect to MySQL

- Confirm MySQL is running
- Confirm port `3306` is available
- Confirm username and password match `application-dev.yaml`
- Confirm `store_api` exists or MySQL permits automatic database creation

### `.env` values are not loading

Confirm `.env` is in the project root and use values in `application-dev.yaml` or environment variables. Restart the application after changing environment values.

### Stripe Checkout does not complete

- Use a valid Stripe test secret key
- Confirm the webhook signing secret
- Forward webhooks to the correct local URL
- Check application logs for Stripe signature or webhook errors

### 401 Unauthorized

The access token may be expired or missing. Call `/auth/refresh` or log in again and send the new token in the `Authorization` header.

### 403 Forbidden

The account is authenticated but does not have the required `ADMIN` role or permission.

## Security Notes

- Never commit `.env`, JWT secrets, database passwords, or Stripe keys
- Rotate every secret that was previously shared or committed
- Use environment variables in production
- Restrict CORS origins to trusted frontend domains
- Use HTTPS and secure cookies in production
- Keep Stripe live keys exclusively in the production secret manager
