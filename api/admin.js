import { randomUUID } from 'node:crypto';
import { checkAdminKey, createUser, currentAdmin, endAdminSession, enforceRateLimit, getDb, hashPassword, startAdminSession } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';

function routeAction(req) {
  const url = new URL(req.url, 'https://lostcore.app');
  return url.searchParams.get('route') || req.query?.route || '';
}

export default async function handler(req, res) {
  const action = routeAction(req);
  if (action === 'session') {
    if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
    try { return json(res, 200, { authenticated: await currentAdmin(await getDb(), req) }); }
    catch (error) { return errorResponse(res, error); }
  }

  if (!['login', 'logout', 'users'].includes(action)) return json(res, 404, { error: 'Not found.' });
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });

  try {
    const db = await getDb();
    if (action === 'login') {
      const body = await readJson(req);
      if (!await enforceRateLimit(db, req, 'owner-admin-login')) return json(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
      if (!checkAdminKey(body.adminKey)) return json(res, 401, { error: 'Owner key is incorrect.' });
      await startAdminSession(db, res);
      return json(res, 200, { ok: true });
    }
    if (action === 'logout') {
      await endAdminSession(db, req, res);
      return json(res, 200, { ok: true });
    }

    if (!await currentAdmin(db, req)) return json(res, 401, { error: 'Owner sign-in required.' });
    const body = await readJson(req);
    const username = String(body.username || '').trim();
    const accountNumber = Number(body.accountNumber);
    const password = String(body.password || '');
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username)) return json(res, 400, { error: 'Use a 3–24 character username with letters, numbers, periods, underscores, or hyphens.' });
    if (!Number.isInteger(accountNumber) || accountNumber < 1 || accountNumber > 999999) return json(res, 400, { error: 'Enter a whole member number from 1 to 999999.' });
    if (password.length < 12 || password.length > 256) return json(res, 400, { error: 'Use a password between 12 and 256 characters.' });
    if (!await enforceRateLimit(db, req, `admin-create:${username.toLowerCase()}:${accountNumber}`)) return json(res, 429, { error: 'Too many account creation attempts. Wait a minute and try again.' });
    const { salt, hash } = await hashPassword(password);
    try { await createUser(db, { id: randomUUID(), username, accountNumber, salt, hash }); }
    catch (error) {
      if (error.code === '23505') return json(res, 409, { error: 'That username or member number is already in use.' });
      throw error;
    }
    return json(res, 201, { ok: true, user: { username, accountNumber } });
  } catch (error) { return errorResponse(res, error); }
}
