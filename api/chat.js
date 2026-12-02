import { currentUser, enforceRateLimit, getDb, insertMessage, memberProfile, recentMessages } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';

function attachmentImage(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw Object.assign(new Error('Invalid photo attachment.'), { status: 400 });
  const match = /^data:image\/(png|jpeg|webp);base64,([a-z\d+/]+=*)$/i.exec(value);
  if (!match) throw Object.assign(new Error('Photos must be PNG, JPEG, or WebP.'), { status: 400 });
  const mime = `image/${match[1].toLowerCase()}`;
  const data = Buffer.from(match[2], 'base64');
  if (!data.length || data.length > 2600 * 1024) throw Object.assign(new Error('Photo must be smaller than 2.6 MB after resizing.'), { status: 400 });
  const valid = mime === 'image/png'
    ? data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : mime === 'image/jpeg'
      ? data[0] === 255 && data[1] === 216 && data[2] === 255
      : data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw Object.assign(new Error('Photo data could not be verified.'), { status: 400 });
  return { data, mime };
}

export default async function handler(req, res) {
  try {
    const db = await getDb();
    const user = await currentUser(db, req);
    if (!user) return json(res, 401, { error: 'Sign in to use member chat.' });
    if (req.method === 'GET') {
      const params = new URL(req.url, 'https://lostcore.app').searchParams;
      const channel = params.get('channel') || 'chat';
      if (!['chat', 'plan', 'photos'].includes(channel)) return json(res, 400, { error: 'Unknown member channel.' });
      const after = params.get('after');
      if (after && (!/^\d{1,19}$/.test(after) || BigInt(after) > 9223372036854775807n)) return json(res, 400, { error: 'Invalid message cursor.' });
      const messages = await recentMessages(db, channel, after, after ? 100 : 60, user.id);
      return json(res, 200, { messages });
    }
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, POST' });
    if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
    const body = await readJson(req, 4 * 1024 * 1024);
    const content = String(body.content ?? '');
    const channel = String(body.channel || 'chat');
    const replyTo = body.replyTo == null ? null : String(body.replyTo);
    if (!['chat', 'plan', 'photos'].includes(channel)) return json(res, 400, { error: 'Unknown member channel.' });
    let attachment;
    try { attachment = attachmentImage(body.attachment); } catch (error) { return json(res, error.status || 400, { error: error.message }); }
    if (!content.trim() && !attachment) return json(res, 400, { error: 'Write a message or attach a photo before sending.' });
    if (attachment && channel !== 'photos') return json(res, 400, { error: 'Photo attachments are available in the Photos channel.' });
    if (replyTo && (!/^\d{1,19}$/.test(replyTo) || BigInt(replyTo) > 9223372036854775807n)) return json(res, 400, { error: 'Invalid reply target.' });
    if (replyTo) {
      const target = await db.query('SELECT message_id FROM lostcore_messages WHERE message_id=$1 AND channel_name=$2 AND is_deleted=FALSE', [replyTo, channel]);
      if (!target.rowCount) return json(res, 400, { error: 'That message is no longer available to reply to.' });
    }
    if (!await enforceRateLimit(db, req, `chat:${user.id}`, 60, 300)) return json(res, 429, { error: 'You’re sending messages too quickly. Please wait a moment.' });
    const stored = await insertMessage(db, user.id, { channel, content, attachment, replyTo });
    const profile = await memberProfile(db, user.id, user.username, false);
    return json(res, 201, { ok: true, message: { ...stored, content, replyTo: replyTo || null, deleted: false, editedAt: null, reactions: [], sender: { username: user.username, displayName: profile.display_name, accountNumber: user.accountNumber, effect: profile.profile_effect, pronouns: profile.pronouns, status: profile.custom_status, frame: profile.avatar_frame, decoration: profile.avatar_decoration, nameFont: profile.name_font, cardStyle: profile.card_style, accent: profile.accent_style, memberTitle: profile.member_title, quote: profile.profile_quote, colorOne: profile.profile_color_one, colorTwo: profile.profile_color_two, profileBackground: profile.profile_background, gradientMotion: profile.gradient_motion, borderStyle: profile.border_style, ambientEffect: profile.ambient_effect, bannerMotion: profile.banner_motion } } });
  } catch (error) { return errorResponse(res, error); }
}
