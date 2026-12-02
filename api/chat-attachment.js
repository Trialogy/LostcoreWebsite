import { chatAttachment, currentUser, getDb } from '../lib/auth-store.js';
import { errorResponse, json } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
  try {
    const db = await getDb();
    if (!await currentUser(db, req)) return json(res, 401, { error: 'Sign in to view chat photos.' });
    const id = new URL(req.url, 'https://lostcore.app').searchParams.get('id');
    if (!id || !/^\d{1,19}$/.test(id) || BigInt(id) > 9223372036854775807n) return json(res, 400, { error: 'Invalid photo reference.' });
    const photo = await chatAttachment(db, id);
    if (!photo || !['image/png', 'image/jpeg', 'image/webp'].includes(photo.mime)) return json(res, 404, { error: 'Photo not found.' });
    res.status(200);
    res.setHeader('Content-Type', photo.mime);
    res.setHeader('Cache-Control', 'private, max-age=60');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.end(photo.data);
  } catch (error) { return errorResponse(res, error); }
}
