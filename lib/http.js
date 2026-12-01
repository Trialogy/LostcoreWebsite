export function json(res, status, body, extra = {}) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  for (const [key, value] of Object.entries(extra)) res.setHeader(key, value);
  return res.status(status).json(body);
}

export function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; }
  catch { return false; }
}

export async function readJson(req, maxBytes = 8192) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    if (Buffer.byteLength(JSON.stringify(req.body)) > maxBytes) throw Object.assign(new Error('Request too large.'), { status: 413 });
    return req.body;
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body) > maxBytes) throw Object.assign(new Error('Request too large.'), { status: 413 });
    return JSON.parse(req.body || '{}');
  }
  if (Buffer.isBuffer(req.body)) {
    if (req.body.byteLength > maxBytes) throw Object.assign(new Error('Request too large.'), { status: 413 });
    return JSON.parse(req.body.toString('utf8') || '{}');
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > maxBytes) throw Object.assign(new Error('Request too large.'), { status: 413 });
  }
  try { return JSON.parse(raw || '{}'); }
  catch { throw Object.assign(new Error('Invalid request.'), { status: 400 }); }
}

export function errorResponse(res, error) {
  if (error.status) return json(res, error.status, { error: error.message });
  if (error.message?.includes('ADMIN_KEY')) return json(res, 503, { error: 'Owner access is not configured yet. Add ADMIN_KEY in the project environment settings.' });
  if (error.message?.startsWith('Missing required environment variable:') || error.message?.includes('DATABASE_URL is not configured')) {
    return json(res, 503, { error: 'Lostcore account storage is not connected yet. Check the Vercel environment settings.' });
  }
  console.error('Lostcore API error:', error.message || 'Unknown error');
  return json(res, 500, { error: 'Something went wrong. Please try again.' });
}
