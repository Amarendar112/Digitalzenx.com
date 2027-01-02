import type { D1DatabaseLike } from '../growth-engine/types';

export interface CrmUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'member';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

const PBKDF2_ITERATIONS = 100_000;
const SESSION_TTL_HOURS = 24;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    return new Uint8Array(0);
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i += 1) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return toHex(new Uint8Array(digest));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256,
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 300_000) return false;
  const salt = fromHex(parts[2]);
  const expectedHex = parts[3];
  if (salt.length < 8 || !expectedHex) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256,
  );
  return timingSafeEqualStr(toHex(new Uint8Array(bits)), expectedHex);
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) return 'Password must be at least 10 characters long.';
  if (password.length > 128) return 'Password is too long.';
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include uppercase, lowercase, and at least one number.';
  }
  return null;
}

export function validateUsername(username: string): string | null {
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    return 'Username must be 3-40 characters (letters, numbers, dot, dash, underscore).';
  }
  return null;
}

export async function verifyHmacSha256Hex(
  secret: string,
  payload: string,
  signatureHeader: string,
): Promise<boolean> {
  const cleaned = signatureHeader.trim().replace(/^sha256=/i, '');
  if (!/^[0-9a-f]{64}$/i.test(cleaned)) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return timingSafeEqualStr(toHex(new Uint8Array(sig)), cleaned.toLowerCase());
}

export async function isLoginRateLimited(
  db: D1DatabaseLike,
  ip: string,
  username: string,
): Promise<boolean> {
  const cutoff = Date.now() - LOGIN_WINDOW_MS;
  const ipHash = await sha256Hex(`ip:${ip}`);
  const userHash = await sha256Hex(`u:${username.toLowerCase()}`);

  await db
    .prepare('DELETE FROM crm_login_attempts WHERE attempted_at < ?')
    .bind(cutoff)
    .run()
    .catch(() => {});

  const ipRow = await db
    .prepare('SELECT COUNT(*) AS cnt FROM crm_login_attempts WHERE key_hash = ? AND attempted_at >= ?')
    .bind(ipHash, cutoff)
    .first<{ cnt: number }>();

  const userRow = await db
    .prepare('SELECT COUNT(*) AS cnt FROM crm_login_attempts WHERE key_hash = ? AND attempted_at >= ?')
    .bind(userHash, cutoff)
    .first<{ cnt: number }>();

  return (ipRow?.cnt ?? 0) >= MAX_FAILED_ATTEMPTS || (userRow?.cnt ?? 0) >= MAX_FAILED_ATTEMPTS;
}

export async function recordFailedLogin(
  db: D1DatabaseLike,
  ip: string,
  username: string,
): Promise<void> {
  const now = Date.now();
  const ipHash = await sha256Hex(`ip:${ip}`);
  const userHash = await sha256Hex(`u:${username.toLowerCase()}`);
  await db
    .prepare('INSERT INTO crm_login_attempts (key_hash, attempted_at) VALUES (?, ?), (?, ?)')
    .bind(ipHash, now, userHash, now)
    .run()
    .catch(() => {});
}

export async function clearFailedLogins(db: D1DatabaseLike, ip: string, username: string): Promise<void> {
  const ipHash = await sha256Hex(`ip:${ip}`);
  const userHash = await sha256Hex(`u:${username.toLowerCase()}`);
  await db
    .prepare('DELETE FROM crm_login_attempts WHERE key_hash IN (?, ?)')
    .bind(ipHash, userHash)
    .run()
    .catch(() => {});
}

export async function createSession(
  db: D1DatabaseLike,
  userId: string,
  userAgent: string,
): Promise<{ token: string; expiresAt: string }> {
  const rawBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toHex(rawBytes);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();

  await db
    .prepare('DELETE FROM crm_sessions WHERE expires_at < ?')
    .bind(new Date().toISOString())
    .run()
    .catch(() => {});

  await db
    .prepare(
      'INSERT INTO crm_sessions (token_hash, user_id, user_agent, expires_at) VALUES (?, ?, ?, ?)',
    )
    .bind(tokenHash, userId, userAgent.slice(0, 200), expiresAt)
    .run();

  return { token, expiresAt };
}

export async function authenticateRequest(
  db: D1DatabaseLike,
  request: Request,
): Promise<{ user: CrmUser; tokenHash: string } | null> {
  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!/^[0-9a-f]{64}$/i.test(token)) return null;
  const tokenHash = await sha256Hex(token);

  const row = await db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.role, u.is_active, u.last_login_at, u.created_at, s.expires_at
       FROM crm_sessions s
       JOIN crm_users u ON u.id = s.user_id
       WHERE s.token_hash = ?
       LIMIT 1`,
    )
    .bind(tokenHash)
    .first<{
      id: string;
      username: string;
      display_name: string;
      role: 'admin' | 'member';
      is_active: number;
      last_login_at: string | null;
      created_at: string;
      expires_at: string;
    }>();

  if (!row || row.is_active !== 1) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.prepare('DELETE FROM crm_sessions WHERE token_hash = ?').bind(tokenHash).run().catch(() => {});
    return null;
  }

  return {
    tokenHash,
    user: {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      role: row.role,
      isActive: true,
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
    },
  };
}
