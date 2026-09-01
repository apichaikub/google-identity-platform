import { auth } from "../config/firebase.js";
import { signInWithPassword } from "../services/identityPlatform.js";

export async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  try {
    const result = await signInWithPassword(email, password);
    res.json({
      idToken: result.idToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn,
      localId: result.localId,
      email: result.email,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}

export async function logout(req, res) {
  try {
    // Revokes every refresh token issued to this user, so the ID token used
    // here (and any other outstanding session) fails checkRevoked afterwards.
    await auth.revokeRefreshTokens(req.user.uid);
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to log out" });
  }
}

export async function getProfile(req, res) {
  try {
    const user = await auth.getUser(req.user.uid);
    res.json({
      uid: user.uid,
      email: user.email,
      emailVerified: user.emailVerified,
      displayName: user.displayName,
      photoURL: user.photoURL,
      disabled: user.disabled,
      createdAt: user.metadata.creationTime,
      lastLoginAt: user.metadata.lastSignInTime,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
}
