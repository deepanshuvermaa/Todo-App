const enc = new TextEncoder();

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function b64UrlEncodeBytes(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlEncode(str) {
  return b64UrlEncodeBytes(enc.encode(str));
}

function b64UrlDecode(b64) {
  const pad = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function ensureAuthTables(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS user_accounts (
        email TEXT PRIMARY KEY,
        name TEXT,
        password_hash TEXT,
        salt TEXT,
        provider TEXT DEFAULT 'email',
        role TEXT DEFAULT 'member',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS app_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`
    )
    .run();
}

export async function getSigningSecret(env) {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  const db = env.todo_db;
  await ensureAuthTables(db);
  const row = await db.prepare("SELECT value FROM app_config WHERE key = 'session_secret'").first();
  if (row?.value) return row.value;

  const rnd = new Uint8Array(32);
  crypto.getRandomValues(rnd);
  const secret = toHex(rnd);
  await db
    .prepare("INSERT OR IGNORE INTO app_config (key, value) VALUES ('session_secret', ?)")
    .bind(secret)
    .run();
  const persisted = await db.prepare("SELECT value FROM app_config WHERE key = 'session_secret'").first();
  return persisted?.value || secret;
}

export function generateSaltHex() {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export async function hashPassword(password, saltHex) {
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits'
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations: 10000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return toHex(derived);
}

export function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signSessionToken(payload, env) {
  const secret = await getSigningSecret(env);
  const full = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000
  };
  const body = b64UrlEncode(JSON.stringify(full));
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body));
  const sigB64 = b64UrlEncodeBytes(new Uint8Array(sig));
  return `${body}.${sigB64}`;
}

export async function verifySessionToken(token, env) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  try {
    const [body, sigB64] = token.split('.');
    const secret = await getSigningSecret(env);
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigPad = sigB64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((sigB64.length + 3) % 4);
    const sigBin = atob(sigPad);
    const sigBytes = new Uint8Array(sigBin.length);
    for (let i = 0; i < sigBin.length; i++) sigBytes[i] = sigBin.charCodeAt(i);

    const ok = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(body));
    if (!ok) return null;

    const payload = JSON.parse(b64UrlDecode(body));
    if (!payload?.uid || (payload.exp && Date.now() > payload.exp)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function extractBearer(request) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}
