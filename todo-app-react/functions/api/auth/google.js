/**
 * Cloudflare Pages Function: /api/auth/google
 * GET  -> returns configured clientId (from Cloudflare env.GOOGLE_CLIENT_ID or env.VITE_GOOGLE_CLIENT_ID)
 * POST -> verifies Google ID token / OAuth access token and returns authenticated D1 user profile
 */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });

export async function onRequestGet({ env }) {
  const clientId = env.GOOGLE_CLIENT_ID || env.VITE_GOOGLE_CLIENT_ID || null;
  return json({
    configured: Boolean(clientId),
    clientId
  });
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const { credential, accessToken, clientId: bodyClientId } = body || {};
    const expectedClientId = env.GOOGLE_CLIENT_ID || env.VITE_GOOGLE_CLIENT_ID || bodyClientId || null;

    let profile = null;

    if (credential) {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      if (!verifyRes.ok) {
        return json({ user: null, error: 'Google ID token verification failed' }, 401);
      }
      const tokenInfo = await verifyRes.json();

      if (expectedClientId && tokenInfo.aud !== expectedClientId) {
        return json({ user: null, error: 'Google token audience mismatch for Client ID' }, 401);
      }
      if (tokenInfo.email_verified !== 'true' && tokenInfo.email_verified !== true) {
        return json({ user: null, error: 'Google email address is not verified' }, 401);
      }

      profile = {
        email: tokenInfo.email,
        name: tokenInfo.name || tokenInfo.given_name || '',
        picture: tokenInfo.picture || '',
        sub: tokenInfo.sub || ''
      };
    } else if (accessToken) {
      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!userRes.ok) {
        return json({ user: null, error: 'Google access token verification failed' }, 401);
      }
      const info = await userRes.json();
      profile = {
        email: info.email,
        name: info.name || info.given_name || '',
        picture: info.picture || '',
        sub: info.sub || ''
      };
    } else {
      return json({ user: null, error: 'Missing Google credential or accessToken' }, 400);
    }

    if (!profile || !profile.email) {
      return json({ user: null, error: 'No email returned by Google' }, 400);
    }

    const cleanEmail = profile.email.trim().toLowerCase();
    const isAdmin = cleanEmail === 'deepanshuverma966@gmail.com';

    const user = {
      id: cleanEmail,
      email: cleanEmail,
      name: profile.name || (isAdmin ? 'Deepanshu Verma' : cleanEmail.split('@')[0]),
      avatar: profile.picture || null,
      googleSub: profile.sub || null,
      provider: 'google',
      role: isAdmin ? 'super_admin' : 'member'
    };

    return json({ user, error: null });
  } catch (err) {
    return json({ user: null, error: err.message || 'Google authentication error' }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
