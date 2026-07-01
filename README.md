# User Management Portal

## Overview

A full-stack user management system built with ASP.NET Core 8 Web API, Angular 17+, and MongoDB. The application provides comprehensive user CRUD operations, role-based access control, profile management, audit logging, and secure authentication with JWT tokens.

## Tech Stack

| Layer      | Technology                  |
|------------|-----------------------------|
| Frontend   | Angular 17+ (TypeScript)    |
| Backend    | ASP.NET Core 8 Web API (C#) |
| Database   | MongoDB 7                   |
| Auth       | JWT (HS256) + BCrypt         |

## Prerequisites

- **Node.js** 18+ and npm
- **.NET 8 SDK**
- **MongoDB** 7 (local instance or Atlas)

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd user-management-portal
```

### 2. Backend setup

```bash
cd backend
dotnet restore
dotnet run
```

The API starts at `http://localhost:5000`.

### 3. Frontend setup

```bash
cd frontend
npm install
ng serve
```

The app opens at `http://localhost:4200`.

## API Endpoints

All business routes are prefixed with `/api/v1`. The health endpoint is exempt from the version prefix.

| Method | Endpoint                              | Auth         | Description                     |
|--------|---------------------------------------|--------------|---------------------------------|
| GET    | `/api/health`                         | Public       | Liveness health check           |
| POST   | `/api/v1/auth/login`                  | Public       | Authenticate and receive JWT    |
| POST   | `/api/v1/auth/refresh`                | Public       | Refresh an access token         |
| GET    | `/api/v1/users`                       | Admin        | List users (paginated)          |
| POST   | `/api/v1/users`                       | Admin        | Create a new user               |
| GET    | `/api/v1/users/{id}`                  | Admin        | Get user by ID                  |
| PUT    | `/api/v1/users/{id}`                  | Admin        | Update a user                   |
| POST   | `/api/v1/users/{id}/deactivate`       | Admin        | Soft-delete (deactivate) a user |
| POST   | `/api/v1/users/{id}/activate`         | Admin        | Restore (activate) a user       |
| GET    | `/api/v1/profile`                     | Authenticated| Get current user profile        |
| PUT    | `/api/v1/profile`                     | Authenticated| Update current user profile     |
| POST   | `/api/v1/profile/password`            | Authenticated| Change password                 |
| POST   | `/api/v1/logs/ingest`                 | Authenticated| Ingest an audit log event       |
| GET    | `/api/v1/logs`                        | Admin        | List audit logs (paginated)     |

## Demo Credentials

The backend seeds an admin user on first run:

| Field    | Value       |
|----------|-------------|
| Username | `admin`     |
| Password | `Admin123!` |

## Docker

Run the entire stack with Docker Compose:

```bash
docker-compose up
```

This starts three services:

- **mongodb** — MongoDB 7 on port `27017`
- **backend** — ASP.NET Core 8 API on port `5000`
- **frontend** — Angular app served by nginx on port `80`

## Environment Variables

See `.env.example` for all configurable variables:

| Variable         | Description                                      | Default                                |
|------------------|--------------------------------------------------|----------------------------------------|
| `MONGODB_URI`    | MongoDB connection string                        | `mongodb://localhost:27017/user_management` |
| `JWT_SECRET`     | JWT signing secret (min 32 chars)                | _(must be set)_                        |
| `ENCRYPTION_KEY` | AES encryption key (32 chars)                    | _(must be set)_                        |
| `CORS_ORIGINS`   | Comma-separated allowed CORS origins             | `http://localhost:4200`                |

## Project Structure

```
├── backend/          # ASP.NET Core 8 Web API
│   ├── Controllers/  # API controllers
│   ├── Data/         # MongoDB context, repositories, seeder
│   ├── Dtos/         # Request/response DTOs
│   ├── Middleware/    # Global exception handler
│   ├── Models/       # Domain models
│   ├── Services/     # Business logic services
│   └── Program.cs    # Application entry point
├── frontend/         # Angular 17+ SPA
│   └── src/
│       └── app/
│           ├── guards/        # Route guards
│           ├── interceptors/  # HTTP interceptors
│           ├── layout/        # App shell components
│           ├── models/        # TypeScript interfaces
│           ├── pages/         # Page components
│           └── services/      # API services
├── contract/         # API contract documentation
├── docker-compose.yml
├── .env.example
└── README.md
```

## License

This project is **private and proprietary**. All rights reserved. Unauthorized copying, distribution, or modification is strictly prohibited.
