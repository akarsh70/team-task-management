import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../../config/env.js';

// Access tokens are short-lived and carry identity claims used by middleware.
export function signAccessToken(user) {
  return jwt.sign(
    { email: user.email, name: user.name },
    config.jwt.accessSecret,
    { subject: String(user.id), expiresIn: config.jwt.accessTtl }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret);
}

// Refresh tokens are opaque-ish JWTs; we also persist a hash so they can be
// rotated and revoked server-side.
export function signRefreshToken(user, tokenId) {
  return jwt.sign(
    { jti: tokenId },
    config.jwt.refreshSecret,
    { subject: String(user.id), expiresIn: config.jwt.refreshTtl }
  );
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, config.jwt.refreshSecret);
}

// We never store the raw refresh token — only a SHA-256 hash, like a password.
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
