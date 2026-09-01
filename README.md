# Google Identity Platform POC

Minimal Node.js (v24) API with three endpoints backed by Google Identity Platform:

- `POST /auth/login` — email/password login (Identity Toolkit REST API). The returned `idToken` carries a hardcoded `userType: "admin"` custom claim.
- `POST /auth/logout` — revokes the user's refresh tokens (Firebase Admin SDK)
- `GET /auth/profile` — returns the authenticated user's profile, including `userType`

## 1. Google Cloud setup

1. Enable **Identity Platform** on a GCP project (console.cloud.google.com → Identity Platform → Enable).
2. Under Identity Platform → **Providers**, enable the **Email/Password** provider.
3. Create at least one user (Identity Platform → Users → Add user), or build a signup flow separately — this POC only covers login/logout/profile.
4. Get a **Web API key**: APIs & Services → Credentials → look for the auto-created "Browser key" (or create one). Put it in `IDENTITY_PLATFORM_API_KEY`.
5. Create a **service account** with the `Firebase Authentication Admin` role, then create a JSON key for it.
6. Save that key as `./credentials/service-account.json` (this path is mounted into the container and is git-ignored).

## 2. Configure environment

```bash
cp .env.example .env
# edit .env: set GCP_PROJECT_ID and IDENTITY_PLATFORM_API_KEY
```

## 3. Run with Docker Compose

```bash
docker compose up --build
```

The API listens on `http://localhost:3000`.

## 4. Try it

```bash
# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"secret123"}'

# Profile (use idToken from login)
curl http://localhost:3000/auth/profile \
  -H "Authorization: Bearer <idToken>"

# Logout
curl -X POST http://localhost:3000/auth/logout \
  -H "Authorization: Bearer <idToken>"
```

## `userType` claim

Every successful login is hardcoded to grant `userType: "admin"` as a custom claim on the user, embedded directly in the returned `idToken`. The client can decode the JWT itself (no API call needed) to read it — e.g. with `jwt-decode` — or read it back from `GET /auth/profile`.

Implementation note: `setCustomUserClaims` only affects tokens minted *after* it runs, but the `idToken` from `signInWithPassword` is already minted. So `login` (`src/controllers/authController.js`) sets the claim, mints a custom token carrying it, and immediately exchanges that custom token for a fresh `idToken` (via the Identity Toolkit REST API's `accounts:signInWithCustomToken`) — that's the token actually returned to the client.

## Notes

- Password verification must go through the Identity Toolkit REST API (`accounts:signInWithPassword`) — the Admin SDK has no API to check a password directly.
- "Logout" here means server-side revocation: `revokeRefreshTokens` invalidates the user's refresh token and makes existing ID tokens fail `verifyIdToken(token, checkRevoked=true)`. The client is still responsible for discarding the token it holds.
