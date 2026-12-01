import { currentUser, getDb, profileByMemberNumber } from '../lib/auth-store.js';
import { errorResponse, json } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
  try {
    const db = await getDb();
    if (!await currentUser(db, req)) return json(res, 401, { error: 'Sign in to view member profiles.' });
    const memberNumber = Number(new URL(req.url, 'https://lostcore.app').searchParams.get('memberNumber'));
    if (!Number.isInteger(memberNumber) || memberNumber < 1 || memberNumber > 999999) return json(res, 400, { error: 'Invalid member number.' });
    const profile = await profileByMemberNumber(db, memberNumber);
    if (!profile) return json(res, 404, { error: 'Member profile not found.' });
    return json(res, 200, { profile });
  } catch (error) { return errorResponse(res, error); }
}
