import {
  ensureAuthTables,
  generateSaltHex,
  hashPassword,
  timingSafeEqualStr,
  signSessionToken
} from './_crypto.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });

export async function onRequestPost({ request, env }) {
  try {
    const { action = 'login', email, password, name } = await request.json();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return json({ user: null, error: 'Email and password are required.' }, 400);
    }
    if (password.length < 6) {
      return json({ user: null, error: 'Password must be at least 6 characters.' }, 400);
    }

    const db = env.todo_db;
    await ensureAuthTables(db);

    const existing = await db
      .prepare('SELECT email, name, password_hash, salt, role FROM user_accounts WHERE email = ?')
      .bind(cleanEmail)
      .first();

    const isAdmin = cleanEmail === 'deepanshuverma966@gmail.com';
    const role = isAdmin ? 'super_admin' : 'member';

    if (action === 'signup') {
      if (existing) {
        return json({ user: null, error: 'An account with this email already exists. Please sign in.' }, 409);
      }
      const salt = generateSaltHex();
      const pwHash = await hashPassword(password, salt);
      const displayName = (name || '').trim() || (isAdmin ? 'Deepanshu Verma' : cleanEmail.split('@')[0]);

      await db
        .prepare(
          'INSERT INTO user_accounts (email, name, password_hash, salt, provider, role) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind(cleanEmail, displayName, pwHash, salt, 'email', role)
        .run();

      const user = { id: cleanEmail, email: cleanEmail, name: displayName, role, provider: 'email' };
      const token = await signSessionToken({ uid: cleanEmail, role }, env);
      return json({ user, token, error: null });
    }

    // Login path
    if (!existing) {
      // One-time secure migration for pre-auth workspaces existing in user_data without password_hash yet
      const legacyWorkspace = await db
        .prepare('SELECT user_id FROM user_data WHERE user_id = ?')
        .bind(cleanEmail)
        .first();

      if (legacyWorkspace) {
        const salt = generateSaltHex();
        const pwHash = await hashPassword(password, salt);
        const displayName = isAdmin ? 'Deepanshu Verma' : cleanEmail.split('@')[0];
        await db
          .prepare(
            'INSERT INTO user_accounts (email, name, password_hash, salt, provider, role) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .bind(cleanEmail, displayName, pwHash, salt, 'email', role)
          .run();

        const user = { id: cleanEmail, email: cleanEmail, name: displayName, role, provider: 'email' };
        const token = await signSessionToken({ uid: cleanEmail, role }, env);
        return json({ user, token, migrated: true, error: null });
      }

      return json({ user: null, error: 'Invalid email or password.' }, 401);
    }

    if (!existing.password_hash || !existing.salt) {
      return json(
        { user: null, error: 'This account uses Google Sign-In. Continue with Google above.' },
        401
      );
    }

    const candidateHash = await hashPassword(password, existing.salt);
    if (!timingSafeEqualStr(candidateHash, existing.password_hash)) {
      return json({ user: null, error: 'Invalid email or password.' }, 401);
    }

    const user = {
      id: cleanEmail,
      email: cleanEmail,
      name: existing.name || cleanEmail.split('@')[0],
      role: existing.role || role,
      provider: 'email'
    };
    const token = await signSessionToken({ uid: cleanEmail, role: user.role }, env);
    return json({ user, token, error: null });
  } catch (err) {
    return json({ user: null, error: err.message || 'Authentication failed' }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}
