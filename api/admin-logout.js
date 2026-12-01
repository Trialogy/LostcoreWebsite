import { endAdminSession, getDb } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    await endAdminSession(await getDb(), req, res);
    return json(res, 200, { ok: true });
  } catch (error) { return errorResponse(res, error); }
}
