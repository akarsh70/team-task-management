import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { withTransaction } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import { authRepository } from './auth.repository.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from './token.service.js';

const BCRYPT_ROUNDS = 10;

function issueTokens(user, conn) {
  const accessToken = signAccessToken(user);
  const jti = crypto.randomUUID();
  const refreshToken = signRefreshToken(user, jti);
  // Derive the absolute expiry from the signed token itself.
  const { exp } = jwt.decode(refreshToken);
  const expiresAt = new Date(exp * 1000);
  return authRepository
    .storeRefreshToken(
      { userId: user.id, tokenHash: hashToken(refreshToken), expiresAt },
      conn
    )
    .then(() => ({ accessToken, refreshToken }));
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

export const authService = {
  async register({ name, email, password }) {
    const existing = await authRepository.findByEmail(email);
    if (existing) throw AppError.conflict('Email is already registered');

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    return withTransaction(async (conn) => {
      const user = await authRepository.createUser({ name, email, passwordHash }, conn);
      const tokens = await issueTokens(user, conn);
      return { user: publicUser(user), ...tokens };
    });
  },

  async login({ email, password }) {
    const user = await authRepository.findByEmail(email);
    // Constant-ish response: same error whether email or password is wrong.
    if (!user) throw AppError.unauthorized('Invalid email or password');

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) throw AppError.unauthorized('Invalid email or password');

    return withTransaction(async (conn) => {
      const tokens = await issueTokens(user, conn);
      return { user: publicUser(user), ...tokens };
    });
  },

  async refresh({ refreshToken }) {
    if (!refreshToken) throw AppError.unauthorized('Refresh token required');

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    const tokenHash = hashToken(refreshToken);

    return withTransaction(async (conn) => {
      const stored = await authRepository.findActiveRefreshToken(tokenHash, conn);
      if (!stored || stored.revoked_at || new Date(stored.expires_at) < new Date()) {
        // Reuse of a rotated/revoked token — treat as compromised and revoke all.
        if (stored && stored.revoked_at) {
          await authRepository.revokeAllForUser(stored.user_id, conn);
        }
        throw AppError.unauthorized('Refresh token is no longer valid');
      }

      const user = await authRepository.findById(Number(payload.sub), conn);
      if (!user) throw AppError.unauthorized('User no longer exists');

      // Rotate: revoke the presented token and issue a fresh pair.
      await authRepository.revokeRefreshToken(stored.id, conn);
      const tokens = await issueTokens(user, conn);
      return { user: publicUser(user), ...tokens };
    });
  },

  async logout({ refreshToken }) {
    if (!refreshToken) return;
    const stored = await authRepository.findActiveRefreshToken(hashToken(refreshToken));
    if (stored && !stored.revoked_at) {
      await authRepository.revokeRefreshToken(stored.id);
    }
  },

  async me(userId) {
    const user = await authRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');
    return publicUser(user);
  },
};
