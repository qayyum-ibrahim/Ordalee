import { Types } from 'mongoose';
import { Session } from '../models/Session.model';
import { hashToken } from '../utils/verificationToken';
import {
  REFRESH_TOKEN_LIFETIME_MS, signAccessToken, signRefreshToken, verifyRefreshToken,
} from '../../../shared/utils/token';

// Two tabs can refresh at the same moment with the same token. The slower one
// is let through for this long after the first one changed it.
const SAME_MOMENT_MS = 60 * 1000;

export interface RefreshResult {
  accessToken: string;
  // Missing when another tab has just set the new cookie already.
  refreshToken?: string;
}

function nextExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_LIFETIME_MS);
}

export async function createSession(userId: string): Promise<Required<RefreshResult>> {
  const sessionId = new Types.ObjectId();
  const refreshToken = signRefreshToken({ userId, sessionId: sessionId.toString() });
  await Session.create({
    _id: sessionId, userId, tokenHash: hashToken(refreshToken), rotatedAt: new Date(), expiresAt: nextExpiry(),
  });
  return { accessToken: signAccessToken({ userId }), refreshToken };
}

// Swaps a refresh token for a new one. Returns null when it must be refused.
export async function refreshSession(token: string): Promise<RefreshResult | null> {
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    return null;
  }
  const { userId, sessionId } = payload;
  if (!sessionId) return null; // Issued before sessions existed.

  const presentedHash = hashToken(token);
  const accessToken = signAccessToken({ userId });
  const refreshToken = signRefreshToken({ userId, sessionId });
  const next = { tokenHash: hashToken(refreshToken), rotatedAt: new Date(), expiresAt: nextExpiry() };

  // The hash is part of the filter, so only one of two requests can win.
  const rotated = await Session.findOneAndUpdate(
    { _id: sessionId, userId, tokenHash: presentedHash },
    { ...next, previousTokenHash: presentedHash }
  );
  if (rotated) return { accessToken, refreshToken };

  const session = await Session.findOne({ _id: sessionId, userId });
  if (!session) return null;

  if (session.previousTokenHash === presentedHash) {
    if (Date.now() - session.rotatedAt.getTime() < SAME_MOMENT_MS) return { accessToken };

    // The newer token was never used, so its reply was most likely lost on a
    // bad connection. Replace it instead of logging the person out.
    const recovered = await Session.findOneAndUpdate(
      { _id: sessionId, tokenHash: session.tokenHash, previousTokenHash: presentedHash },
      next
    );
    return recovered ? { accessToken, refreshToken } : { accessToken };
  }

  // An old, already replaced token: someone else may hold a copy. End this
  // session so neither copy works.
  await Session.deleteOne({ _id: sessionId });
  return null;
}

export async function endSession(token: string): Promise<void> {
  try {
    const { sessionId } = verifyRefreshToken(token);
    if (sessionId) await Session.deleteOne({ _id: sessionId });
  } catch {
    // Already invalid or expired, nothing to end.
  }
}

export async function endAllSessions(userId: string): Promise<void> {
  await Session.deleteMany({ userId });
}
