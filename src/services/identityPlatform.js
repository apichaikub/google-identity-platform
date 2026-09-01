const IDENTITY_TOOLKIT_BASE = "https://identitytoolkit.googleapis.com/v1";

/**
 * Verifies email/password credentials against Identity Platform via the
 * Identity Toolkit REST API (the only way to validate a password server-side;
 * the Admin SDK cannot check passwords itself).
 */
export async function signInWithPassword(email, password) {
  const apiKey = process.env.IDENTITY_PLATFORM_API_KEY;
  const response = await fetch(
    `${IDENTITY_TOOLKIT_BASE}/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const message = data?.error?.message || "Authentication failed";
    const error = new Error(message);
    error.status = response.status === 400 ? 401 : response.status;
    throw error;
  }

  return data;
}

/**
 * Exchanges a Firebase custom token (minted server-side with custom claims)
 * for a real ID token that actually carries those claims. Needed because
 * setCustomUserClaims only affects tokens minted *after* it runs — the ID
 * token from signInWithPassword above is already minted and won't have them.
 */
export async function signInWithCustomToken(token) {
  const apiKey = process.env.IDENTITY_PLATFORM_API_KEY;
  const response = await fetch(
    `${IDENTITY_TOOLKIT_BASE}/accounts:signInWithCustomToken?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, returnSecureToken: true }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const message = data?.error?.message || "Failed to exchange custom token";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}
