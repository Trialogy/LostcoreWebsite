import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';
import { checkPassword, convertLegacyUser, enforceRateLimit, findLegacyUser, getDb, startSession } from '../lib/auth-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const username = String(body.username || '').trim();
    const accountNumber = Number(body.accountNumber);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length > 256) return json(res, 401, { error: 'Existing account details are incorrect.' });
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username)) return json(res, 400, { error: 'Use a valid 3–24 character username.' });
    if (!Number.isInteger(accountNumber) || accountNumber < 1 || accountNumber > 999999) return json(res, 400, { error: 'Enter a whole member number from 1 to 999999.' });
    const db = await getDb();
    if (!await enforceRateLimit(db, req, `legacy:${email}:${username.toLowerCase()}:${accountNumber}`)) return json(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
    const legacyUser = await findLegacyUser(db, email);
    const valid = legacyUser
      ? await checkPassword(password, legacyUser.password_salt, legacyUser.password_hash)
      : await checkPassword(password, Buffer.alloc(16), Buffer.alloc(64));
    if (!legacyUser || !valid) return json(res, 401, { error: 'Existing account details are incorrect.' });
    if (legacyUser.username_digest || legacyUser.account_number) return json(res, 409, { error: 'This account has already been converted. Sign in with its username and member number.' });
    try {
      const updated = await convertLegacyUser(db, legacyUser, { username, accountNumber });
      if (!updated) return json(res, 409, { error: 'This account has already been converted. Sign in with its username and member number.' });
    } catch (error) { if (error.code === '23505') return json(res, 409, { error: 'That username or member number is already in use. Choose another.' }); throw error; }
    await startSession(db, legacyUser.id, res);
    return json(res, 200, { ok: true, user: { username, accountNumber } });
  } catch (error) { return errorResponse(res, error); }
}
