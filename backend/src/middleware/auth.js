import { verifyAccessToken } from '../modules/auth/token.service.js';
import { AppError } from '../utils/AppError.js';

// Authenticates a request from the `Authorization: Bearer <access-token>` header.
// On success attaches `req.user = { id, email, name }`.
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(AppError.unauthorized('Missing or malformed Authorization header'));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: Number(payload.sub), email: payload.email, name: payload.name };
    next();
  } catch (err) {
    next(AppError.unauthorized('Invalid or expired access token'));
  }
}
