import { checkAdminKey, enforceRateLimit, getDb, startAdminSession } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    const body = await readJson(req);
    const db = await getDb();
    if (!await enforceRateLimit(db, req, 'owner-admin-login')) return json(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
    if (!checkAdminKey(body.adminKey)) return json(res, 401, { error: 'Owner key is incorrect.' });
    await startAdminSession(db, res);
    return json(res, 200, { ok: true });
  } catch (error) { return errorResponse(res, error); }
}
