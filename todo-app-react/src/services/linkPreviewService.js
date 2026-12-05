/**
 * Shared Link Preview Service — fetches real OpenGraph metadata via Edge API (/api/link-preview)
 */

export function normalizeUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function fetchLinkPreview(rawUrl) {
  const normalized = normalizeUrl(rawUrl);
  const parsed = new URL(normalized);
  const domain = parsed.hostname.replace(/^www\./, '');
  const defaultFavicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  const ytMatch = normalized.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  const fallbackImg = ytMatch ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg` : null;

  try {
    const res = await fetch(`/api/link-preview?url=${encodeURIComponent(normalized)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && !data.error) {
        return {
          url: data.url || normalized,
          domain: data.domain || domain,
          title: data.title || domain,
          description: data.description || `Saved resource from ${domain}`,
          image: data.image || fallbackImg,
          favicon: data.favicon || defaultFavicon,
          siteName: data.siteName || domain
        };
      }
    }
  } catch {
    // Fallback below if offline
  }

  return {
    url: normalized,
    domain,
    title: domain + (parsed.pathname !== '/' ? parsed.pathname : ''),
    description: `Saved resource from ${domain}`,
    image: fallbackImg,
    favicon: defaultFavicon,
    siteName: domain
  };
}
