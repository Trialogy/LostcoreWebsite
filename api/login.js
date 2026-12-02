import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';
import { checkPassword, enforceRateLimit, findUser, getDb, startSession } from '../lib/auth-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    const body = await readJson(req);
    const username = String(body.username || '').trim();
    const accountNumber = Number(body.accountNumber);
    const password = String(body.password || '');
    if (username.length > 24 || !Number.isInteger(accountNumber) || accountNumber < 1 || accountNumber > 999999 || password.length > 256) return json(res, 401, { error: 'Member details or password are incorrect.' });
    const db = await getDb();
    if (!await enforceRateLimit(db, req, `${username.toLowerCase()}:${accountNumber}`)) return json(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
    const user = await findUser(db, username, accountNumber);
    const valid = user
      ? await checkPassword(password, user.password_salt, user.password_hash)
      : await checkPassword(password, Buffer.alloc(16), Buffer.alloc(64));
    if (!user || !valid) return json(res, 401, { error: 'Member details or password are incorrect.' });
    await startSession(db, user.id, res);
    return json(res, 200, { ok: true, user: { username: user.username, accountNumber: user.accountNumber } });
  } catch (error) { return errorResponse(res, error); }
}
