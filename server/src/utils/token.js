import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';

// Week 6 — JWT signing/verification for login sessions.
//
// The signing secret comes from the JWT_SECRET environment variable
// (see server/.env.example). It is NEVER hard-coded in the repo:
// if JWT_SECRET is not set, the server generates a random secret for
// this boot only and warns about it — logins then stop working after
// a restart until a real JWT_SECRET is configured, which is the safe
// failure mode for a missing secret.
let secret = process.env.JWT_SECRET;
if (!secret) {
  secret = randomBytes(32).toString('hex');
  console.warn(
    'WARNING: JWT_SECRET is not set — using a random per-boot secret. ' +
      'Set JWT_SECRET in server/.env so logins survive restarts.',
  );
}

const TOKEN_TTL = process.env.JWT_EXPIRES_IN || '7d';

// Signs a token carrying the user's id, email and role.
export function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    secret,
    { expiresIn: TOKEN_TTL },
  );
}

// Verifies a token and returns its payload. Throws on an invalid or
// expired token — callers turn that into a 401.
export function verifyToken(token) {
  return jwt.verify(token, secret);
}
