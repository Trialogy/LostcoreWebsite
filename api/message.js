import { currentUser, enforceRateLimit, getDb, mutateMessage } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';

const ALLOWED_REACTIONS = new Set(['😀', '😂', '🥲', '😮', '😢', '🔥', '👍', '👎', '🎉', '👀', '🤍', '🖤', '🙌', '✨', '💯', '🤝']);

export default async function handler(req, res) {
  if (!['PATCH', 'DELETE', 'POST'].includes(req.method)) return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'PATCH, DELETE, POST' });
  if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
  try {
    const db = await getDb();
    const user = await currentUser(db, req);
    if (!user) return json(res, 401, { error: 'Sign in to manage chat messages.' });
    if (!await enforceRateLimit(db, req, `message-action:${user.id}`, 120, 360)) return json(res, 429, { error: 'Slow down a moment before trying another message action.' });
    const params = new URL(req.url, 'https://lostcore.app').searchParams;
    const id = params.get('id');
    if (!id || !/^\d{1,19}$/.test(id) || BigInt(id) > 9223372036854775807n) return json(res, 400, { error: 'Invalid message ID.' });
    const body = req.method === 'DELETE' ? {} : await readJson(req, 8192);
    let action = req.method === 'PATCH' ? 'edit' : req.method === 'DELETE' ? 'delete' : String(body.action || '');
    const content = String(body.content ?? '');
    const emoji = String(body.emoji || '');
    if (action === 'edit' && !content.trim()) return json(res, 400, { error: 'A message cannot be empty. Delete it instead.' });
    if (action === 'react' && !ALLOWED_REACTIONS.has(emoji)) return json(res, 400, { error: 'Choose an emoji from the reaction picker.' });
    if (!['edit', 'delete', 'react'].includes(action)) return json(res, 400, { error: 'Unknown message action.' });
    const result = await mutateMessage(db, user, { id, action, content, emoji });
    if (result.missing) return json(res, 404, { error: 'Message not found.' });
    if (result.forbidden) return json(res, 403, { error: 'You can only edit or delete your own messages.' });
    if (result.invalid) return json(res, 400, { error: 'Unknown message action.' });
    return json(res, 200, { ok: true, ...result });
  } catch (error) { return errorResponse(res, error); }
}
