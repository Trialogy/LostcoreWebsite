import { randomUUID } from 'node:crypto';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';
import { createUser, enforceRateLimit, getDb, hashPassword, startSession } from '../lib/auth-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim().slice(0, 60);
    const password = String(body.password || '');
    if (name.length < 2) return json(res, 400, { error: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json(res, 400, { error: 'Enter a valid email address.' });
    if (password.length < 12) return json(res, 400, { error: 'Use a password with at least 12 characters.' });
    if (password.length > 256) return json(res, 400, { error: 'Password is too long.' });
    const db = await getDb();
    if (!await enforceRateLimit(db, req, email)) return json(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
    const { salt, hash } = await hashPassword(password);
    const id = randomUUID();
    try { await createUser(db, { id, email, name, salt, hash }); }
    catch (error) { if (error.code === '23505') return json(res, 409, { error: 'An account with that email already exists. Try signing in.' }); throw error; }
    await startSession(db, id, res);
    return json(res, 201, { ok: true, user: { name, email } });
  } catch (error) { return errorResponse(res, error); }
}
