import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';
import { ApiError } from './errorHandler.js';
import { asyncHandler } from './asyncHandler.js';

// Week 6 — authentication middleware.
//
// Every shop-data route (products, categories, dashboard) sits behind
// requireAuth: the request must carry
//   Authorization: Bearer <token>
// where the token came from POST /api/auth/login or /register.
// Missing, malformed, invalid or expired tokens all get the same
// consistent 401 { "error": "..." } response as the rest of the API.
// On success the logged-in user is attached as req.user.
export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'Invalid or expired token. Please log in again.');
  }

  req.user = user;
  next();
});
