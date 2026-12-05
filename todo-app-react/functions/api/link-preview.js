/**
 * Cloudflare Pages Function: /api/link-preview?url=...
 * Fetches OpenGraph & HTML metadata at the edge for Link Manager & Note Embeds
 */

const decodeEntities = (str = '') =>
  str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim();

const extractMeta = (html, name) => {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, 'i')
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) return decodeEntities(m[1]);
  }
  return '';
};

const jsonResponse = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600'
    }
  });

export async function onRequestGet(context) {
  const { request } = context;
  const reqUrl = new URL(request.url);
  let targetUrl = reqUrl.searchParams.get('url') || '';

  if (!targetUrl) {
    return jsonResponse({ error: 'Missing url parameter' }, 400);
  }

  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = 'https://' + targetUrl;
  }

  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return jsonResponse({ error: 'Invalid URL' }, 400);
  }

  const domain = parsed.hostname.replace(/^www\./, '');
  const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  // Fast YouTube thumbnail detection
  const ytMatch = targetUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  const defaultYtImage = ytMatch ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg` : null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(targetUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    clearTimeout(timer);

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return jsonResponse({
        url: targetUrl,
        domain,
        title: domain + parsed.pathname,
        description: `Resource at ${domain}`,
        image: defaultYtImage,
        favicon,
        siteName: domain
      });
    }

    const rawHtml = await res.text();
    const headEnd = rawHtml.indexOf('</head>');
    const html = rawHtml.slice(0, headEnd > 0 ? Math.min(headEnd + 200, 750000) : 350000);
    const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const rawTitle =
      extractMeta(html, 'og:title') ||
      extractMeta(html, 'twitter:title') ||
      (titleTagMatch ? decodeEntities(titleTagMatch[1]) : '') ||
      domain;

    const description =
      extractMeta(html, 'og:description') ||
      extractMeta(html, 'twitter:description') ||
      extractMeta(html, 'description') ||
      `Saved link from ${domain}`;

    let image =
      extractMeta(html, 'og:image') ||
      extractMeta(html, 'twitter:image') ||
      defaultYtImage ||
      null;

    if (image && image.startsWith('/')) {
      image = `${parsed.origin}${image}`;
    }

    const siteName = extractMeta(html, 'og:site_name') || domain;

    return jsonResponse({
      url: res.url || targetUrl,
      domain,
      title: rawTitle,
      description,
      image,
      favicon,
      siteName
    });
  } catch {
    return jsonResponse({
      url: targetUrl,
      domain,
      title: domain + (parsed.pathname !== '/' ? parsed.pathname : ''),
      description: `External resource on ${domain}`,
      image: defaultYtImage,
      favicon,
      siteName: domain
    });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
