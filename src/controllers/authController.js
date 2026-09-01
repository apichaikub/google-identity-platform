import { auth } from "../config/firebase.js";
import { signInWithPassword, signInWithCustomToken } from "../services/identityPlatform.js";

export async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  try {
    const result = await signInWithPassword(email, password);

    // Hardcoded for this POC: every user is granted userType=admin. The
    // idToken above was minted before the claim existed, so mint a custom
    // token carrying it and exchange that for a fresh idToken that does.
    await auth.setCustomUserClaims(result.localId, { userType: "admin" });
    const customToken = await auth.createCustomToken(result.localId, { userType: "admin" });
    const withClaims = await signInWithCustomToken(customToken);

    res.json({
      idToken: withClaims.idToken,
      refreshToken: withClaims.refreshToken,
      expiresIn: withClaims.expiresIn,
      localId: result.localId,
      email: result.email,
      userType: "admin",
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

    console.log('user', user)

    res.json({
      uid: user.uid,
      email: user.email,
      emailVerified: user.emailVerified,
      displayName: user.displayName,
      photoURL: user.photoURL,
      disabled: user.disabled,
      userType: user.customClaims?.userType || null,
      createdAt: user.metadata.creationTime,
      lastLoginAt: user.metadata.lastSignInTime,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
}
