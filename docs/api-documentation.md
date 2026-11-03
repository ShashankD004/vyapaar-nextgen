# API Gateway & Microservices Documentation

## 1. Overview & General Conventions

The Vyapaar NextGEN API Gateway (`apps/api/gateway`) serves as the central reverse proxy and policy enforcement point for all external client traffic.

- **Base URL (Local Development)**: `http://localhost:4000`
- **Supported Content-Type**: `application/json`
- **Security Headers**: Enforced via Helmet (HSTS, CSP, X-Content-Type-Options, Frameguard)
- **CORS Configuration**: Restricted to verified frontend origins via `CORS_ORIGIN` allowlist
- **Tracing Header**: `x-correlation-id` returned on every response
- **Rate Limiting**: Sliding window rate limits enforced (default 100 req/min per IP)
- **Interactive Documentation**: Available at `/api/v1/docs` (Gateway) and `/api/v1/auth/docs` (Auth Service)

---

## 2. Gateway System Endpoints

### 2.1. Liveness Health Check
- **Method**: `GET`
- **Path**: `/health`
- **Response**: `200 OK`
```json
{
  "status": "ok",
  "service": "api-gateway",
  "version": "0.1.0",
  "timestamp": "2026-11-03T10:00:00.000Z",
  "uptimeSeconds": 142,
  "nodeVersion": "v24.20.0",
  "memory": {
    "heapUsedMb": 28.45,
    "heapTotalMb": 34.22,
    "rssMb": 68.12
  }
}
```

### 2.2. Readiness Probe
- **Method**: `GET`
- **Path**: `/ready`
- **Response**: `200 OK`

### 2.3. API v1 Service Directory
- **Method**: `GET`
- **Path**: `/api/v1`
- **Response Code**: `200 OK`
```json
{
  "name": "Vyapaar NextGEN API",
  "version": "v1",
  "status": "operational",
  "documentation": "/api/v1/docs",
  "correlationId": "8f43-41bb-92ac-7928d3ef04f2",
  "activeServicesCount": 1,
  "services": [
    {
      "name": "auth-service",
      "prefix": "/api/v1/auth"
    }
  ],
  "note": "Module 2: API Gateway active with Auth Service registered."
}
```

---

## 3. Authentication Endpoints (`/api/v1/auth/*`)

All authentication requests are routed by the Gateway to `auth-service` (`http://localhost:4001`).

### 3.1. User Registration
Registers a new user account with hashed password and triggers verification token.
- **Method**: `POST`
- **Path**: `/api/v1/auth/register`
- **Request Body**:
```json
{
  "firstName": "Ada",
  "lastName": "Lovelace",
  "email": "ada@example.com",
  "password": "StrongPassword123!",
  "phoneNumber": "+919876543210"
}
```
- **Response Code**: `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully. Please verify your email address.",
  "data": {
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "Ada",
      "lastName": "Lovelace",
      "email": "ada@example.com",
      "status": "pending_verification",
      "isEmailVerified": false
    }
  }
}
```

### 3.2. Email Verification
Verifies account onboarding with a single-use verification token.
- **Method**: `POST`
- **Path**: `/api/v1/auth/verify-email`
- **Request Body**:
```json
{
  "token": "64_char_hex_verification_token"
}
```
- **Response Code**: `200 OK`

### 3.3. User Login
Authenticates credentials and returns a short-lived access JWT and opaque refresh token.
- **Method**: `POST`
- **Path**: `/api/v1/auth/login`
- **Request Body**:
```json
{
  "email": "ada@example.com",
  "password": "StrongPassword123!"
}
```
- **Response Code**: `200 OK`
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "7e2a9b...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "Ada",
      "lastName": "Lovelace",
      "email": "ada@example.com",
      "status": "active"
    }
  }
}
```

### 3.4. Refresh Token Rotation
Exchanges a single-use refresh token for a newly rotated access and refresh token pair.
- **Method**: `POST`
- **Path**: `/api/v1/auth/refresh`
- **Request Body**:
```json
{
  "refreshToken": "7e2a9b..."
}
```
- **Response Code**: `200 OK`

### 3.5. Logout (Single Session)
Revokes the presented refresh token session.
- **Method**: `POST`
- **Path**: `/api/v1/auth/logout`
- **Request Body**:
```json
{
  "refreshToken": "7e2a9b..."
}
```
- **Response Code**: `200 OK`

### 3.6. Logout All (All Sessions)
Revokes all active refresh token sessions for the authenticated user across all devices.
- **Method**: `POST`
- **Path**: `/api/v1/auth/logout-all`
- **Headers**: `Authorization: Bearer <accessToken>`
- **Response Code**: `200 OK`

### 3.7. Current User Profile
Retrieves sanitized profile details for the authenticated user.
- **Method**: `GET`
- **Path**: `/api/v1/auth/me`
- **Headers**: `Authorization: Bearer <accessToken>`
- **Response Code**: `200 OK`
```json
{
  "success": true,
  "message": "User profile retrieved",
  "data": {
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "Ada",
      "lastName": "Lovelace",
      "email": "ada@example.com",
      "status": "active",
      "isEmailVerified": true
    }
  }
}
```

### 3.8. Forgot Password
Initiates a password reset email without revealing whether the email exists.
- **Method**: `POST`
- **Path**: `/api/v1/auth/forgot-password`
- **Request Body**:
```json
{
  "email": "ada@example.com"
}
```
- **Response Code**: `200 OK`

### 3.9. Reset Password
Sets a new password using a valid reset token and automatically revokes all existing sessions.
- **Method**: `POST`
- **Path**: `/api/v1/auth/reset-password`
- **Request Body**:
```json
{
  "token": "64_char_hex_reset_token",
  "newPassword": "NewStrongPassword456!"
}
```
- **Response Code**: `200 OK`

---

## 4. Standard Error Envelope Format

All unhandled errors and operational client exceptions return a structured error response:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Endpoint not found: GET /api/v1/unknown",
    "statusCode": 404,
    "details": null,
    "timestamp": "2026-11-03T10:00:00.000Z",
    "correlationId": "0bf7677f-1d48-4cb3-a550-e4ea6c28fdb7"
  }
}
```
