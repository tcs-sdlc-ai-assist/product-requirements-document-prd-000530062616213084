# API Contract — User Management System

> **Single source of truth** for both the Angular frontend and the ASP.NET Core 8 Web API backend.
> Every frontend API call and every backend route declaration MUST conform to this document.

---

## Table of Contents

1. [Global Conventions](#1-global-conventions)
2. [Authentication Contract](#2-authentication-contract)
3. [Pagination Contract](#3-pagination-contract)
4. [Error Response Contract](#4-error-response-contract)
5. [Endpoints](#5-endpoints)
   - [Health](#51-health)
   - [Auth](#52-auth)
   - [Users (Admin)](#53-users-admin)
   - [Profile](#54-profile)
   - [Logs](#55-logs)
6. [Shared Types](#6-shared-types)
7. [Enum Values](#7-enum-values)
8. [Access Control Matrix](#8-access-control-matrix)

---

## 1. Global Conventions

| Convention              | Value                                                                 |
|-------------------------|-----------------------------------------------------------------------|
| **Versioned base path** | `/api/v1` — all business routes are prefixed with this                |
| **Health endpoint**     | `/api/health` — exempt from the version prefix                        |
| **Trailing slash**      | **No trailing slash** — all paths end without `/`                     |
| **JSON casing**         | **camelCase** — all request and response field names                  |
| **Content-Type**        | `application/json` for all request and response bodies                |
| **Date format**         | ISO 8601 UTC — `"2024-06-01T12:34:56Z"`                              |
| **ID format**           | String (MongoDB ObjectId hex string, 24 characters)                   |
| **API base URL env var**| Frontend: `VITE_API_URL` (Angular uses environment.ts equivalent)     |
| **Production API base** | `''` (empty string — same-origin); `/api/v1` is in the request path   |
| **Dev API base**        | `http://localhost:5000` (matches backend `launchSettings.json`)       |

---

## 2. Authentication Contract

| Aspect                  | Value                                                                 |
|-------------------------|-----------------------------------------------------------------------|
| **Token format**        | Signed JWT (HS256)                                                    |
| **Transport**           | `Authorization: Bearer <token>` header                                |
| **Token storage key**   | `authToken` in `localStorage`                                         |
| **Refresh token key**   | `refreshToken` in `localStorage`                                      |
| **Signing secret**      | Read from config `Jwt:Secret` — non-empty, ≥ 32 characters           |
| **Issuer / Audience**   | Read from config `Jwt:Issuer` / `Jwt:Audience` — same on sign & verify|
| **Token issuer endpoint** | `POST /api/v1/auth/login` — the backend MUST expose this            |
| **Password hashing**    | BCrypt — never plaintext                                              |
| **Roles**               | `Admin`, `User`                                                       |
| **Claims**              | `sub` (user id), `role` (Admin\|User), standard `exp`/`iss`/`aud`     |

### Public endpoints (no auth required)

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `GET /api/health`

All other endpoints require a valid `Authorization: Bearer <token>` header.

### 401 handling

The frontend's global 401 interceptor MUST **exclude** auth endpoints (`/api/v1/auth/login`, `/api/v1/auth/refresh`). A `401` from login means "wrong credentials" — surface it inline, do NOT redirect to `/login`.

---

## 3. Pagination Contract

All list endpoints use a **body wrapper** — never a bare array, never a count header.

### Wrapper shape

```typescript
interface PaginatedResponse<T> {
  items: T[];      // The page of results
  total: number;   // Total matching records across all pages
  page: number;    // Current page number (1-based)
  pageSize: number; // Items per page
}
```

### Bounds

| Parameter  | Default | Min | Max (backend cap) |
|------------|---------|-----|-------------------|
| `page`     | 1       | 1   | —                 |
| `pageSize` | 10      | 1   | 100               |

- **Page index is 1-based.**
- The backend MUST reject `pageSize > 100` with `422 Unprocessable Entity`.
- The frontend MUST NOT send `pageSize` greater than 100.
- Both sides default `page` to `1` and `pageSize` to `10` when omitted.

---

## 4. Error Response Contract

All error responses use this shape:

```typescript
interface ErrorResponse {
  status: number;       // HTTP status code
  message: string;      // Human-readable error message
  errors?: string[];    // Optional array of field-level or detail errors
}
```

### Standard status codes

| Code | Meaning                                      |
|------|----------------------------------------------|
| 400  | Bad request / validation error               |
| 401  | Unauthorized — missing/invalid/expired token, or wrong credentials on login |
| 403  | Forbidden — valid token but insufficient role |
| 404  | Resource not found                           |
| 409  | Conflict (e.g., duplicate username)          |
| 422  | Unprocessable entity (e.g., pageSize > 100)  |
| 500  | Internal server error                        |

---

## 5. Endpoints

### 5.1 Health

#### `GET /api/health`

> Unauthenticated liveness probe. Exempt from `/api/v1` prefix.

**Auth:** None (public)

**Response `200 OK`:**

```json
{
  "status": "ok"
}
```

---

### 5.2 Auth

#### `POST /api/v1/auth/login`

> Authenticate a user and receive a signed JWT.

**Auth:** None (public)

**Request body — `LoginRequest`:**

```json
{
  "username": "admin",
  "password": "P@ssw0rd!"
}
```

| Field      | Type   | Required | Validation                          |
|------------|--------|----------|-------------------------------------|
| `username` | string | Yes      | Non-empty                           |
| `password` | string | Yes      | Non-empty                           |

**Response `200 OK` — `LoginResponse`:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
  "role": "Admin",
  "expiresIn": 3600
}
```

| Field          | Type   | Description                              |
|----------------|--------|------------------------------------------|
| `token`        | string | Signed JWT access token                  |
| `refreshToken` | string | Refresh token for obtaining new access tokens |
| `role`         | string | User role: `"Admin"` or `"User"`         |
| `expiresIn`    | number | Token lifetime in seconds                |

**Error `401 Unauthorized`:**

```json
{
  "status": 401,
  "message": "Invalid username or password"
}
```

---

#### `POST /api/v1/auth/refresh`

> Obtain a new access token using a refresh token.

**Auth:** None (public)

**Request body — `RefreshRequest`:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
}
```

| Field          | Type   | Required | Validation |
|----------------|--------|----------|------------|
| `refreshToken` | string | Yes      | Non-empty  |

**Response `200 OK` — `RefreshResponse`:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
  "expiresIn": 3600
}
```

| Field      | Type   | Description                    |
|------------|--------|--------------------------------|
| `token`    | string | New signed JWT access token    |
| `expiresIn`| number | Token lifetime in seconds      |

**Error `401 Unauthorized`:**

```json
{
  "status": 401,
  "message": "Invalid or expired refresh token"
}
```

---

### 5.3 Users (Admin)

> All user management endpoints require **Admin** role.

#### `GET /api/v1/users`

> List users with pagination, search, sort, and filter.

**Auth:** Bearer JWT — **Admin only**

**Query parameters:**

| Parameter   | Type   | Default      | Description                                      |
|-------------|--------|--------------|--------------------------------------------------|
| `page`      | number | 1            | Page number (1-based)                            |
| `pageSize`  | number | 10           | Items per page (max 100)                         |
| `search`    | string | —            | Search by username, aadhaar, pan, city           |
| `sortBy`    | string | `"createdAt"`| Sort field: `username`, `city`, `country`, `education`, `createdAt` |
| `sortOrder` | string | `"asc"`      | Sort direction: `"asc"` or `"desc"`              |
| `country`   | string | —            | Filter by country (exact match)                  |
| `education` | string | —            | Filter by education (exact match)                |
| `status`    | string | —            | Filter by active status: `"true"` or `"false"`   |

**Response `200 OK` — `PaginatedResponse<UserResponse>`:**

```json
{
  "items": [
    {
      "id": "64a1b2c3d4e5f6a7b8c9d0e1",
      "username": "alice",
      "aadhaar": "123456789012",
      "pan": "ABCDE1234F",
      "city": "Mumbai",
      "country": "India",
      "education": "Masters",
      "isActive": true,
      "role": "User",
      "createdAt": "2024-06-01T12:00:00Z",
      "updatedAt": "2024-06-15T08:30:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "pageSize": 10
}
```

**Error `403 Forbidden`:**

```json
{
  "status": 403,
  "message": "Admin access required"
}
```

---

#### `POST /api/v1/users`

> Create a new user.

**Auth:** Bearer JWT — **Admin only**

**Request body — `CreateUserRequest`:**

```json
{
  "username": "alice",
  "password": "StrongP@ss1",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Mumbai",
  "country": "India",
  "education": "Masters",
  "role": "User"
}
```

| Field       | Type   | Required | Validation                                                    |
|-------------|--------|----------|---------------------------------------------------------------|
| `username`  | string | Yes      | Unique, 3–32 chars, alphanumeric/underscore                   |
| `password`  | string | Yes      | Min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special    |
| `aadhaar`   | string | Yes      | Exactly 12 digits                                             |
| `pan`       | string | Yes      | 10 chars, format `[A-Z]{5}[0-9]{4}[A-Z]{1}`                  |
| `city`      | string | Yes      | Non-empty                                                     |
| `country`   | string | Yes      | Non-empty                                                     |
| `education` | string | Yes      | Non-empty                                                     |
| `role`      | string | Yes      | `"Admin"` or `"User"`                                         |

**Response `201 Created` — `UserResponse`:**

```json
{
  "id": "64a1b2c3d4e5f6a7b8c9d0e1",
  "username": "alice",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Mumbai",
  "country": "India",
  "education": "Masters",
  "isActive": true,
  "role": "User",
  "createdAt": "2024-06-01T12:00:00Z",
  "updatedAt": "2024-06-01T12:00:00Z"
}
```

**Error `409 Conflict`:**

```json
{
  "status": 409,
  "message": "Username already exists"
}
```

**Error `400 Bad Request`:**

```json
{
  "status": 400,
  "message": "Validation failed",
  "errors": [
    "Password must contain at least 1 uppercase letter",
    "Aadhaar must be exactly 12 digits"
  ]
}
```

---

#### `GET /api/v1/users/{id}`

> Get a single user by ID.

**Auth:** Bearer JWT — **Admin or User** (User can view own profile via `/api/v1/profile`)

**Path parameters:**

| Parameter | Type   | Description                    |
|-----------|--------|--------------------------------|
| `id`      | string | User ID (24-char hex ObjectId) |

**Response `200 OK` — `UserResponse`:**

```json
{
  "id": "64a1b2c3d4e5f6a7b8c9d0e1",
  "username": "alice",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Mumbai",
  "country": "India",
  "education": "Masters",
  "isActive": true,
  "role": "User",
  "createdAt": "2024-06-01T12:00:00Z",
  "updatedAt": "2024-06-15T08:30:00Z"
}
```

**Error `404 Not Found`:**

```json
{
  "status": 404,
  "message": "User not found"
}
```

---

#### `PUT /api/v1/users/{id}`

> Update an existing user.

**Auth:** Bearer JWT — **Admin only**

**Path parameters:**

| Parameter | Type   | Description                    |
|-----------|--------|--------------------------------|
| `id`      | string | User ID (24-char hex ObjectId) |

**Request body — `UpdateUserRequest`:**

```json
{
  "username": "alice_updated",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Delhi",
  "country": "India",
  "education": "PhD",
  "role": "Admin"
}
```

| Field       | Type   | Required | Validation                                                    |
|-------------|--------|----------|---------------------------------------------------------------|
| `username`  | string | Yes      | Unique, 3–32 chars, alphanumeric/underscore                   |
| `aadhaar`   | string | Yes      | Exactly 12 digits                                             |
| `pan`       | string | Yes      | 10 chars, format `[A-Z]{5}[0-9]{4}[A-Z]{1}`                  |
| `city`      | string | Yes      | Non-empty                                                     |
| `country`   | string | Yes      | Non-empty                                                     |
| `education` | string | Yes      | Non-empty                                                     |
| `role`      | string | Yes      | `"Admin"` or `"User"`                                         |

> **Note:** Password is NOT updatable via this endpoint. Use the password change endpoint.

**Response `200 OK` — `UserResponse`:**

```json
{
  "id": "64a1b2c3d4e5f6a7b8c9d0e1",
  "username": "alice_updated",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Delhi",
  "country": "India",
  "education": "PhD",
  "isActive": true,
  "role": "Admin",
  "createdAt": "2024-06-01T12:00:00Z",
  "updatedAt": "2024-06-20T10:00:00Z"
}
```

**Error `404 Not Found`:**

```json
{
  "status": 404,
  "message": "User not found"
}
```

**Error `409 Conflict`:**

```json
{
  "status": 409,
  "message": "Username already exists"
}
```

---

#### `POST /api/v1/users/{id}/deactivate`

> Soft-delete a user (set `isActive` to `false`).

**Auth:** Bearer JWT — **Admin only**

**Path parameters:**

| Parameter | Type   | Description                    |
|-----------|--------|--------------------------------|
| `id`      | string | User ID (24-char hex ObjectId) |

**Request body:** None

**Response `204 No Content`:** _(empty body)_

**Error `404 Not Found`:**

```json
{
  "status": 404,
  "message": "User not found"
}
```

---

#### `POST /api/v1/users/{id}/activate`

> Restore a soft-deleted user (set `isActive` to `true`).

**Auth:** Bearer JWT — **Admin only**

**Path parameters:**

| Parameter | Type   | Description                    |
|-----------|--------|--------------------------------|
| `id`      | string | User ID (24-char hex ObjectId) |

**Request body:** None

**Response `204 No Content`:** _(empty body)_

**Error `404 Not Found`:**

```json
{
  "status": 404,
  "message": "User not found"
}
```

---

### 5.4 Profile

> Profile endpoints operate on the **currently authenticated user** (identified by the JWT `sub` claim).

#### `GET /api/v1/profile`

> Get the current user's profile.

**Auth:** Bearer JWT — **Admin or User**

**Response `200 OK` — `ProfileResponse`:**

```json
{
  "id": "64a1b2c3d4e5f6a7b8c9d0e1",
  "username": "alice",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Mumbai",
  "country": "India",
  "education": "Masters",
  "isActive": true,
  "role": "User",
  "createdAt": "2024-06-01T12:00:00Z",
  "updatedAt": "2024-06-15T08:30:00Z"
}
```

> **Note:** `ProfileResponse` has the same shape as `UserResponse`.

---

#### `PUT /api/v1/profile`

> Update the current user's profile.

**Auth:** Bearer JWT — **Admin or User**

**Request body — `UpdateProfileRequest`:**

```json
{
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Delhi",
  "country": "India",
  "education": "PhD"
}
```

| Field       | Type   | Required | Validation                                                    |
|-------------|--------|----------|---------------------------------------------------------------|
| `aadhaar`   | string | Yes      | Exactly 12 digits                                             |
| `pan`       | string | Yes      | 10 chars, format `[A-Z]{5}[0-9]{4}[A-Z]{1}`                  |
| `city`      | string | Yes      | Non-empty                                                     |
| `country`   | string | Yes      | Non-empty                                                     |
| `education` | string | Yes      | Non-empty                                                     |

> **Note:** Users cannot change their own `username`, `role`, or `isActive` status.

**Response `200 OK` — `ProfileResponse`:**

```json
{
  "id": "64a1b2c3d4e5f6a7b8c9d0e1",
  "username": "alice",
  "aadhaar": "123456789012",
  "pan": "ABCDE1234F",
  "city": "Delhi",
  "country": "India",
  "education": "PhD",
  "isActive": true,
  "role": "User",
  "createdAt": "2024-06-01T12:00:00Z",
  "updatedAt": "2024-06-20T10:00:00Z"
}
```

---

#### `POST /api/v1/profile/password`

> Change the current user's password.

**Auth:** Bearer JWT — **Admin or User**

**Request body — `ChangePasswordRequest`:**

```json
{
  "currentPassword": "OldP@ssw0rd!",
  "newPassword": "NewStr0ng!Pass"
}
```

| Field             | Type   | Required | Validation                                                 |
|-------------------|--------|----------|------------------------------------------------------------|
| `currentPassword` | string | Yes      | Must match the user's current password                     |
| `newPassword`     | string | Yes      | Min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special |

**Response `204 No Content`:** _(empty body)_

**Error `400 Bad Request`:**

```json
{
  "status": 400,
  "message": "Current password is incorrect"
}
```

---

### 5.5 Logs

#### `POST /api/v1/logs/ingest`

> Ingest a log event. Called internally by the backend services.

**Auth:** Bearer JWT — **Admin or User** (typically called server-side)

**Request body — `IngestLogRequest`:**

```json
{
  "userId": "64a1b2c3d4e5f6a7b8c9d0e1",
  "action": "LOGIN_SUCCESS",
  "timestamp": "2024-06-01T12:34:56Z",
  "status": "SUCCESS",
  "details": "User logged in from 203.0.113.42"
}
```

| Field       | Type   | Required | Validation                                                                                                                                  |
|-------------|--------|----------|---------------------------------------------------------------------------------------------------------------------------------------------|
| `userId`    | string | Yes      | Valid 24-char hex ObjectId                                                                                                                  |
| `action`    | string | Yes      | One of: `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `CREATE_USER`, `UPDATE_USER`, `DELETE_USER`, `RESTORE_USER`, `UPDATE_PROFILE`, `CHANGE_PASSWORD` |
| `timestamp` | string | Yes      | ISO 8601 UTC datetime                                                                                                                       |
| `status`    | string | Yes      | `"SUCCESS"` or `"FAILURE"`                                                                                                                  |
| `details`   | string | No       | Free-text description of the event                                                                                                          |

**Response `201 Created`:**

```json
{
  "logId": "65c8e1f2a9b3c4d5e6f7a8b9"
}
```

**Error `400 Bad Request`:**

```json
{
  "status": 400,
  "message": "Validation failed",
  "errors": [
    "action must be one of: LOGIN_SUCCESS, LOGIN_FAILURE, CREATE_USER, UPDATE_USER, DELETE_USER, RESTORE_USER, UPDATE_PROFILE, CHANGE_PASSWORD"
  ]
}
```

---

#### `GET /api/v1/logs`

> List audit logs with pagination, filter, and sort.

**Auth:** Bearer JWT — **Admin only**

**Query parameters:**

| Parameter   | Type   | Default       | Description                                                                                                                                 |
|-------------|--------|---------------|---------------------------------------------------------------------------------------------------------------------------------------------|
| `page`      | number | 1             | Page number (1-based)                                                                                                                       |
| `pageSize`  | number | 10            | Items per page (max 100)                                                                                                                    |
| `userId`    | string | —             | Filter by user ID                                                                                                                           |
| `action`    | string | —             | Filter by action enum value                                                                                                                 |
| `status`    | string | —             | Filter by status: `"SUCCESS"` or `"FAILURE"`                                                                                                |
| `sortBy`    | string | `"timestamp"` | Sort field: `timestamp`, `action`, `status`                                                                                                 |
| `sortOrder` | string | `"desc"`      | Sort direction: `"asc"` or `"desc"`                                                                                                         |

**Response `200 OK` — `PaginatedResponse<LogEntryResponse>`:**

```json
{
  "items": [
    {
      "id": "65c8e1f2a9b3c4d5e6f7a8b9",
      "userId": "64a1b2c3d4e5f6a7b8c9d0e1",
      "action": "LOGIN_SUCCESS",
      "timestamp": "2024-06-01T12:34:56Z",
      "status": "SUCCESS",
      "details": "User logged in from 203.0.113.42"
    }
  ],
  "total": 124,
  "page": 1,
  "pageSize": 10
}
```

**Error `403 Forbidden`:**

```json
{
  "status": 403,
  "message": "Admin access required"
}
```

---

## 6. Shared Types

### `UserResponse`

```typescript
interface UserResponse {
  id: string;           // MongoDB ObjectId hex string
  username: string;
  aadhaar: string;      // 12-digit string
  pan: string;          // 10-char string, format [A-Z]{5}[0-9]{4}[A-Z]
  city: string;
  country: string;
  education: string;
  isActive: boolean;
  role: string;         // "Admin" | "User"
  createdAt: string;    // ISO 8601 UTC
  updatedAt: string;    // ISO 8601 UTC
}
```

### `ProfileResponse`

Same shape as `UserResponse`.

```typescript
type ProfileResponse = UserResponse;
```

### `LogEntryResponse`

```typescript
interface LogEntryResponse {
  id: string;           // MongoDB ObjectId hex string
  userId: string;       // MongoDB ObjectId hex string
  action: string;       // LogAction enum value
  timestamp: string;    // ISO 8601 UTC
  status: string;       // "SUCCESS" | "FAILURE"
  details: string;      // Free-text description
}
```

### `PaginatedResponse<T>`

```typescript
interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
```

### `ErrorResponse`

```typescript
interface ErrorResponse {
  status: number;
  message: string;
  errors?: string[];
}
```

### `LoginRequest`

```typescript
interface LoginRequest {
  username: string;
  password: string;
}
```

### `LoginResponse`

```typescript
interface LoginResponse {
  token: string;
  refreshToken: string;
  role: string;         // "Admin" | "User"
  expiresIn: number;    // seconds
}
```

### `RefreshRequest`

```typescript
interface RefreshRequest {
  refreshToken: string;
}
```

### `RefreshResponse`

```typescript
interface RefreshResponse {
  token: string;
  expiresIn: number;    // seconds
}
```

### `CreateUserRequest`

```typescript
interface CreateUserRequest {
  username: string;
  password: string;
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
  role: string;         // "Admin" | "User"
}
```

### `UpdateUserRequest`

```typescript
interface UpdateUserRequest {
  username: string;
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
  role: string;         // "Admin" | "User"
}
```

### `UpdateProfileRequest`

```typescript
interface UpdateProfileRequest {
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
}
```

### `ChangePasswordRequest`

```typescript
interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
```

### `IngestLogRequest`

```typescript
interface IngestLogRequest {
  userId: string;
  action: string;       // LogAction enum value
  timestamp: string;    // ISO 8601 UTC
  status: string;       // "SUCCESS" | "FAILURE"
  details?: string;
}
```

---

## 7. Enum Values

### Roles

| Value   | Description                        |
|---------|------------------------------------|
| `Admin` | Full access to user CRUD and logs  |
| `User`  | Access to own profile only         |

### Log Actions

| Value              | Description                     |
|--------------------|---------------------------------|
| `LOGIN_SUCCESS`    | Successful login attempt        |
| `LOGIN_FAILURE`    | Failed login attempt            |
| `CREATE_USER`      | New user created                |
| `UPDATE_USER`      | User details updated            |
| `DELETE_USER`      | User soft-deleted (deactivated) |
| `RESTORE_USER`     | User reactivated                |
| `UPDATE_PROFILE`   | User profile updated            |
| `CHANGE_PASSWORD`  | User password changed           |

### Log Status

| Value     | Description          |
|-----------|----------------------|
| `SUCCESS` | Operation succeeded  |
| `FAILURE` | Operation failed     |

### Sort Order

| Value  | Description |
|--------|-------------|
| `asc`  | Ascending   |
| `desc` | Descending  |

---

## 8. Access Control Matrix

| Endpoint                              | Method | Public | User | Admin |
|---------------------------------------|--------|--------|------|-------|
| `GET /api/health`                     | GET    | ✅     | ✅   | ✅    |
| `POST /api/v1/auth/login`            | POST   | ✅     | ✅   | ✅    |
| `POST /api/v1/auth/refresh`          | POST   | ✅     | ✅   | ✅    |
| `GET /api/v1/users`                  | GET    | ❌     | ❌   | ✅    |
| `POST /api/v1/users`                 | POST   | ❌     | ❌   | ✅    |
| `GET /api/v1/users/{id}`             | GET    | ❌     | ❌   | ✅    |
| `PUT /api/v1/users/{id}`             | PUT    | ❌     | ❌   | ✅    |
| `POST /api/v1/users/{id}/deactivate` | POST   | ❌     | ❌   | ✅    |
| `POST /api/v1/users/{id}/activate`   | POST   | ❌     | ❌   | ✅    |
| `GET /api/v1/profile`                | GET    | ❌     | ✅   | ✅    |
| `PUT /api/v1/profile`                | PUT    | ❌     | ✅   | ✅    |
| `POST /api/v1/profile/password`      | POST   | ❌     | ✅   | ✅    |
| `POST /api/v1/logs/ingest`           | POST   | ❌     | ✅   | ✅    |
| `GET /api/v1/logs`                   | GET    | ❌     | ❌   | ✅    |

---

## Seeded Dev Credentials

For local development, the backend seeds one admin user:

| Field      | Value          |
|------------|----------------|
| `username` | `admin`        |
| `password` | `Admin@123!`   |
| `role`     | `Admin`        |

The frontend login page may display these as demo credentials. The password is BCrypt-hashed in the seed — the plaintext shown here MUST match what was hashed.
