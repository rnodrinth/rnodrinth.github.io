// Cloudflare Worker: fetches Meta video links so your page is allowed to read them.
const allowed = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(meta\.com|oculus\.com|fbcdn\.net)$/.test(x.hostname); } catch { return false; } };
const cors = { 'access-control-allow-origin': '*' };
const fail = m => new Response(m, { status: 400, headers: cors });
const get = u => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36', accept: '*/*' } });

export default {
  async fetch(req) {
    const url = new URL(req.url).searchParams.get('url');
    if (!url || !allowed(url)) return fail('Only Meta links are supported');
    let r = await get(url);
    if ((r.headers.get('content-type') || '').includes('text/html')) {
      const page = (await r.text()).replace(/\\\//g, '/').replace(/\\u0025/g, '%').replace(/\\u0026/g, '&').replace(/&amp;/g, '&');
      const video = page.match(/property="og:video(?::secure_url|:url)?"\s+content="([^"]+)"/)?.[1]
        || page.match(/https:\/\/[^"'\s<>\\]+\.mp4[^"'\s<>\\]*/)?.[0];
      if (!video || !allowed(video)) return fail('No video found on that page. Download it from the Meta Horizon app instead.');
      r = await get(video);
    }
    if (!r.ok) return fail('Meta refused the download');
    return new Response(r.body, { headers: { ...cors, 'content-type': r.headers.get('content-type') || 'video/mp4' } });
  }
};
