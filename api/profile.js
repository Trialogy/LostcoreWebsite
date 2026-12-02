import { currentUser, getDb, memberProfile, updateMemberProfile } from '../lib/auth-store.js';
import { checkOrigin, errorResponse, json, readJson } from '../lib/http.js';

function dataUrlImage(value, field, maxBytes) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string') throw Object.assign(new Error(`Invalid ${field} image.`), { status: 400 });
  const match = /^data:image\/(png|jpeg|webp);base64,([a-z\d+/]+=*)$/i.exec(value);
  if (!match) throw Object.assign(new Error(`${field} must be a PNG, JPEG, or WebP image.`), { status: 400 });
  const mime = `image/${match[1].toLowerCase()}`;
  const data = Buffer.from(match[2], 'base64');
  if (!data.length || data.length > maxBytes) throw Object.assign(new Error(`${field} image is too large.`), { status: 400 });
  const valid = mime === 'image/png'
    ? data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : mime === 'image/jpeg'
      ? data[0] === 255 && data[1] === 216 && data[2] === 255
      : data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw Object.assign(new Error(`${field} image data could not be verified.`), { status: 400 });
  return { data, mime };
}

const imageDataUrl = (data, mime) => data ? `data:${mime};base64,${Buffer.from(data).toString('base64')}` : null;

export default async function handler(req, res) {
  if (!['GET', 'PUT'].includes(req.method)) return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, PUT' });
  try {
    const db = await getDb();
    const user = await currentUser(db, req);
    if (!user) return json(res, 401, { error: 'Sign in to manage your profile.' });
    if (req.method === 'GET') {
      const profile = await memberProfile(db, user.id, user.username);
      return json(res, 200, { profile: { username: user.username, accountNumber: user.accountNumber, displayName: profile.display_name, bio: profile.bio, status: profile.custom_status, pronouns: profile.pronouns, frame: profile.avatar_frame, bannerEffect: profile.banner_effect, decoration: profile.avatar_decoration, nameFont: profile.name_font, cardStyle: profile.card_style, accent: profile.accent_style, memberTitle: profile.member_title, quote: profile.profile_quote, colorOne: profile.profile_color_one, colorTwo: profile.profile_color_two, profileBackground: profile.profile_background, gradientMotion: profile.gradient_motion, borderStyle: profile.border_style, ambientEffect: profile.ambient_effect, bannerMotion: profile.banner_motion, effect: profile.profile_effect, avatar: imageDataUrl(profile.avatar_data, profile.avatar_mime), banner: imageDataUrl(profile.banner_data, profile.banner_mime) } });
    }
    if (!checkOrigin(req)) return json(res, 403, { error: 'Request origin rejected.' });
    const body = await readJson(req, 4 * 1024 * 1024);
    const displayName = String(body.displayName || '').trim();
    const bio = String(body.bio || '').trim();
    const effect = String(body.effect || 'none');
    const status = String(body.status || '').trim();
    const pronouns = String(body.pronouns || '').trim();
    const frame = String(body.frame || 'circle');
    const bannerEffect = String(body.bannerEffect || 'grid');
    const decoration = String(body.decoration || 'none');
    const nameFont = String(body.nameFont || 'clean');
    const cardStyle = String(body.cardStyle || 'classic');
    const accent = String(body.accent || 'silver');
    const memberTitle = String(body.memberTitle || '').trim();
    const quote = String(body.quote || '').trim();
    const colorOne = String(body.colorOne || '#303033');
    const colorTwo = String(body.colorTwo || '#111113');
    const profileBackground = String(body.profileBackground || 'gradient');
    const gradientMotion = String(body.gradientMotion || 'drift');
    const borderStyle = String(body.borderStyle || 'glow');
    const ambientEffect = String(body.ambientEffect || 'none');
    const bannerMotion = String(body.bannerMotion || 'static');
    if (!displayName || displayName.length > 32) return json(res, 400, { error: 'Display name must be 1–32 characters.' });
    if (bio.length > 350) return json(res, 400, { error: 'Bio must be 350 characters or fewer.' });
    if (status.length > 80 || pronouns.length > 40) return json(res, 400, { error: 'Status or pronouns are too long.' });
    if (memberTitle.length > 32 || quote.length > 120) return json(res, 400, { error: 'Profile title or quote is too long.' });
    if (!['none', 'halo', 'scanline', 'glitch', 'orbit', 'frost'].includes(effect)) return json(res, 400, { error: 'Choose an available profile effect.' });
    if (!['circle', 'rounded', 'square'].includes(frame)) return json(res, 400, { error: 'Choose an available avatar shape.' });
    if (!['grid', 'soft', 'scan', 'none'].includes(bannerEffect)) return json(res, 400, { error: 'Choose an available banner treatment.' });
    if (!['none', 'crest', 'laurel', 'diamond', 'halo', 'orbit'].includes(decoration)) return json(res, 400, { error: 'Choose an available avatar decoration.' });
    if (!['clean', 'serif', 'mono', 'rounded'].includes(nameFont)) return json(res, 400, { error: 'Choose an available name style.' });
    if (!['classic', 'compact', 'showcase'].includes(cardStyle)) return json(res, 400, { error: 'Choose an available profile layout.' });
    if (!['silver', 'ash', 'charcoal'].includes(accent)) return json(res, 400, { error: 'Choose an available grayscale tone.' });
    if (!/^#[0-9a-f]{6}$/i.test(colorOne) || !/^#[0-9a-f]{6}$/i.test(colorTwo)) return json(res, 400, { error: 'Choose valid profile colors.' });
    if (!['solid', 'gradient'].includes(profileBackground) || !['none', 'drift', 'shimmer'].includes(gradientMotion)) return json(res, 400, { error: 'Choose an available profile background.' });
    if (!['solid', 'double', 'glow'].includes(borderStyle) || !['none', 'grain', 'spark'].includes(ambientEffect)) return json(res, 400, { error: 'Choose an available profile effect.' });
    if (!['static', 'drift', 'shine'].includes(bannerMotion)) return json(res, 400, { error: 'Choose an available banner animation.' });
    const avatar = dataUrlImage(body.avatar, 'Avatar', 700 * 1024);
    const banner = dataUrlImage(body.banner, 'Banner', 1600 * 1024);
    await updateMemberProfile(db, user.id, { displayName, bio, status, pronouns, frame, bannerEffect, decoration, nameFont, cardStyle, accent, memberTitle, quote, colorOne, colorTwo, profileBackground, gradientMotion, borderStyle, ambientEffect, bannerMotion, effect, avatar, banner });
    const profile = await memberProfile(db, user.id, user.username);
    return json(res, 200, { ok: true, profile: { username: user.username, accountNumber: user.accountNumber, displayName: profile.display_name, bio: profile.bio, status: profile.custom_status, pronouns: profile.pronouns, frame: profile.avatar_frame, bannerEffect: profile.banner_effect, decoration: profile.avatar_decoration, nameFont: profile.name_font, cardStyle: profile.card_style, accent: profile.accent_style, memberTitle: profile.member_title, quote: profile.profile_quote, colorOne: profile.profile_color_one, colorTwo: profile.profile_color_two, profileBackground: profile.profile_background, gradientMotion: profile.gradient_motion, borderStyle: profile.border_style, ambientEffect: profile.ambient_effect, bannerMotion: profile.banner_motion, effect: profile.profile_effect, avatar: imageDataUrl(profile.avatar_data, profile.avatar_mime), banner: imageDataUrl(profile.banner_data, profile.banner_mime) } });
  } catch (error) { return errorResponse(res, error); }
}
