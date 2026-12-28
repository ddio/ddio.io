// 掛在 ddio.io 的 Cloudflare Worker（名稱 ddio-io）：把請求轉給 GitHub Pages。
// 不用 GitHub Pages 的自訂網域，是因為 ddio.io 在 GitHub 那邊被別人的站佔用。
const ORIGIN = 'https://ddio.github.io';
const PREFIX = '/ddio.io';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const upstream = await fetch(ORIGIN + PREFIX + url.pathname + url.search, {
      method: request.method,
      headers: { Accept: request.headers.get('Accept') || '*/*' },
      redirect: 'manual',
    });
    const headers = new Headers(upstream.headers);
    const location = headers.get('Location');
    if (location) {
      const target = new URL(location, ORIGIN + PREFIX + url.pathname);
      if (target.origin === ORIGIN && target.pathname.startsWith(PREFIX)) {
        headers.set('Location', (target.pathname.slice(PREFIX.length) || '/') + target.search);
      }
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
