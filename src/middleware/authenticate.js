import { auth } from "../config/firebase.js";

/**
 * Verifies the Firebase/Identity Platform ID token sent as a Bearer token
 * and attaches the decoded claims to req.user.
 */
export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  try {
    // checkRevoked also rejects tokens issued before a logout revoked them.
    req.user = await auth.verifyIdToken(token, true);
    req.token = token;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
