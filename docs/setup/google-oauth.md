# Google OAuth / OIDC Setup Guide — Vyapaar NextGEN

Vyapaar NextGEN supports **Continue with Google** using Google OIDC ID token verification on the backend (`POST /api/v1/auth/google`) paired with the application's own JWT/refresh-session lifecycle, RBAC, and multi-tenant isolation.

---

## 1. Create / Select a Google Cloud Project

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Select an existing project or click **New Project** to create one for Vyapaar NextGEN.

---

## 2. Configure the OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**.
2. Choose **External** (or **Internal** if restricting to a Google Workspace domain).
3. Fill in:
   - **App name**: `Vyapaar NextGEN`
   - **User support email**: your support email
   - **Developer contact information**: your admin email
4. Add scopes: `openid`, `email`, `profile`.
5. For production, add your authorized domain(s) under **Authorized domains**.

---

## 3. Create the OAuth 2.0 Client ID

1. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Select **Application type**: **Web application**.
3. Name it `Vyapaar NextGEN Web`.
4. Under **Authorized JavaScript origins**, add:
   - Local development: `http://localhost:5173`
   - (Production: add your HTTPS production frontend origin, e.g. `https://app.yourdomain.com`)
5. Under **Authorized redirect URIs**, add:
   - Local development: `http://localhost:4000/api/v1/auth/google/callback`
   - (Production: add `https://api.yourdomain.com/api/v1/auth/google/callback`)
6. Click **Create** and copy the **Client ID** and **Client Secret**.

---

## 4. Configure Environment Variables

Add the following variables to your root `.env` file (never commit `.env` to Git; never expose `GOOGLE_CLIENT_SECRET` in frontend code):

```dotenv
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_CALLBACK_URL=http://localhost:4000/api/v1/auth/google/callback
```

The frontend automatically queries `GET /api/v1/auth/google/config` through the API Gateway (`http://localhost:4000`) to detect whether `GOOGLE_CLIENT_ID` is configured.

---

## 5. Restart & Verify

1. Stop running services: `.\scripts\stop-local.ps1`
2. Start services: `.\scripts\start-local.ps1`
3. Open `http://localhost:5173/login`.
4. Click **Continue with Google**, complete Google sign-in, and verify:
   - `POST /api/v1/auth/google` returns `200 OK` with Vyapaar `accessToken`, `refreshToken`, and `user`.
   - `GET /api/v1/organizations` loads the user's organization memberships.
   - RBAC permissions and tenant isolation behave identically to email/password login.
