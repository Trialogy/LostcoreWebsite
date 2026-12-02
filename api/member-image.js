import { currentUser, getDb, profileImage } from '../lib/auth-store.js';
import { errorResponse, json } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
  try {
    const db = await getDb();
    if (!await currentUser(db, req)) return json(res, 401, { error: 'Sign in to view member images.' });
    const params = new URL(req.url, 'https://lostcore.app').searchParams;
    const memberNumber = Number(params.get('memberNumber'));
    const kind = params.get('kind') === 'banner' ? 'banner' : 'avatar';
    if (!Number.isInteger(memberNumber) || memberNumber < 1 || memberNumber > 999999) return json(res, 400, { error: 'Invalid member number.' });
    const image = await profileImage(db, memberNumber, kind);
    if (!image?.data || !['image/png', 'image/jpeg', 'image/webp'].includes(image.mime)) return json(res, 404, { error: 'Image not found.' });
    res.status(200);
    res.setHeader('Content-Type', image.mime);
    res.setHeader('Cache-Control', 'private, max-age=60');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.end(image.data);
  } catch (error) { return errorResponse(res, error); }
}
