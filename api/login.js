import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';
import { checkPassword, enforceRateLimit, findUser, getDb, startSession } from '../lib/auth-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (email.length > 254 || password.length > 256) return json(res, 401, { error: 'Email or password is incorrect.' });
    const db = await getDb();
    if (!await enforceRateLimit(db, req, email)) return json(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
    const user = await findUser(db, email);
    const valid = user
      ? await checkPassword(password, user.password_salt, user.password_hash)
      : await checkPassword(password, Buffer.alloc(16), Buffer.alloc(64));
    if (!user || !valid) return json(res, 401, { error: 'Email or password is incorrect.' });
    await startSession(db, user.id, res);
    return json(res, 200, { ok: true, user: { name: user.name, email: user.email } });
  } catch (error) { return errorResponse(res, error); }
}
