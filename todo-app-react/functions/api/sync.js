import { extractBearer, verifySessionToken } from './auth/_crypto.js';

const cors = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*'
};

async function authenticateSyncRequest(request, env, requestedUserId) {
  const bearer = extractBearer(request);
  if (!bearer) return { ok: false, status: 401, error: 'Authentication token required' };
  const payload = await verifySessionToken(bearer, env);
  if (!payload || !payload.uid) {
    return { ok: false, status: 401, error: 'Invalid or expired session token' };
  }
  if (requestedUserId && payload.uid !== requestedUserId.trim().toLowerCase()) {
    return { ok: false, status: 403, error: 'Forbidden workspace access' };
  }
  return { ok: true, uid: payload.uid };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const userId = (url.searchParams.get('userId') || '').trim().toLowerCase();

  const auth = await authenticateSyncRequest(request, env, userId);
  if (!auth.ok) {
    return new Response(JSON.stringify({ data: null, error: auth.error }), {
      status: auth.status,
      headers: cors
    });
  }

  try {
    const row = await env.todo_db
      .prepare('SELECT data, updated_at FROM user_data WHERE user_id = ?')
      .bind(auth.uid)
      .first();

    if (!row) {
      return new Response(JSON.stringify({ data: null, error: null }), { headers: cors });
    }

    return new Response(
      JSON.stringify({ data: JSON.parse(row.data), updatedAt: row.updated_at, error: null }),
      { headers: cors }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: cors });
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const userId = (body.userId || '').trim().toLowerCase();

    const auth = await authenticateSyncRequest(request, env, userId);
    if (!auth.ok) {
      return new Response(JSON.stringify({ success: false, error: auth.error }), {
        status: auth.status,
        headers: cors
      });
    }

    const appData = JSON.stringify(body.data || {});
    await env.todo_db
      .prepare(`
        INSERT INTO user_data (user_id, data, updated_at)
        VALUES (?, ?, datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
      `)
      .bind(auth.uid, appData)
      .run();

    return new Response(JSON.stringify({ success: true, error: null }), { headers: cors });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: cors
    });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}
