import { currentUser, enforceRateLimit, getDb, insertMessage, memberProfile, recentMessages } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';

export default async function handler(req, res) {
  try {
    const db = await getDb();
    const user = await currentUser(db, req);
    if (!user) return json(res, 401, { error: 'Sign in to use member chat.' });
    if (req.method === 'GET') {
      const after = new URL(req.url, 'https://lostcore.app').searchParams.get('after');
      if (after && (!/^\d{1,19}$/.test(after) || BigInt(after) > 9223372036854775807n)) return json(res, 400, { error: 'Invalid message cursor.' });
      const messages = await recentMessages(db, after, after ? 100 : 60);
      return json(res, 200, { messages });
    }
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, POST' });
    if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
    const body = await readJson(req, 4 * 1024 * 1024);
    const content = String(body.content ?? '');
    if (!content.trim()) return json(res, 400, { error: 'Write a message before sending.' });
    if (!await enforceRateLimit(db, req, `chat:${user.id}`, 60, 300)) return json(res, 429, { error: 'You’re sending messages too quickly. Please wait a moment.' });
    const stored = await insertMessage(db, user.id, content);
    const profile = await memberProfile(db, user.id, user.username, false);
    return json(res, 201, { ok: true, message: { ...stored, content, sender: { username: user.username, displayName: profile.display_name, accountNumber: user.accountNumber, effect: profile.profile_effect } } });
  } catch (error) { return errorResponse(res, error); }
}
