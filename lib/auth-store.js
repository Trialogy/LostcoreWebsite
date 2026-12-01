import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';

const { Pool } = pg;
const scrypt = promisify(scryptCallback);
const SESSION_DAYS = 14;
const ADMIN_SESSION_HOURS = 12;
const pool = globalThis.__lostcorePool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 7000, idleTimeoutMillis: 10000 });
let schemaReady;

function envKey(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  const key = Buffer.from(value, 'base64');
  if (key.length !== 32) throw new Error(`${name} must be a base64-encoded 32-byte key.`);
  return key;
}
const appKey = () => envKey('APP_KEY');
const subkey = purpose => Buffer.from(hkdfSync('sha256', appKey(), 'lostcore-v1', purpose, 32));
const usernameDigest = username => createHmac('sha256', subkey('username-index')).update(username.trim().toLowerCase()).digest('hex');
const emailDigest = email => createHmac('sha256', subkey('email-index')).update(email.trim().toLowerCase()).digest('hex');
const tokenDigest = token => createHash('sha256').update(token).digest('hex');

export async function getDb() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.');
  if (!schemaReady) schemaReady = pool.query(`
    CREATE TABLE IF NOT EXISTS lostcore_users (
      id TEXT PRIMARY KEY,
      email_digest CHAR(64) UNIQUE,
      username_digest CHAR(64),
      account_number INTEGER CHECK (account_number IS NULL OR account_number BETWEEN 1 AND 999999),
      password_salt BYTEA NOT NULL,
      password_hash BYTEA NOT NULL,
      profile_cipher BYTEA NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE lostcore_users ALTER COLUMN email_digest DROP NOT NULL;
    ALTER TABLE lostcore_users ADD COLUMN IF NOT EXISTS username_digest CHAR(64);
    ALTER TABLE lostcore_users ADD COLUMN IF NOT EXISTS account_number INTEGER;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='lostcore_users_account_number_range') THEN
        ALTER TABLE lostcore_users ADD CONSTRAINT lostcore_users_account_number_range CHECK (account_number IS NULL OR account_number BETWEEN 1 AND 999999);
      END IF;
    END $$;
    CREATE UNIQUE INDEX IF NOT EXISTS lostcore_users_username_unique ON lostcore_users(username_digest) WHERE username_digest IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS lostcore_users_number_unique ON lostcore_users(account_number) WHERE account_number IS NOT NULL;
    CREATE TABLE IF NOT EXISTS lostcore_sessions (
      token_digest CHAR(64) PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES lostcore_users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL
    );
    CREATE INDEX IF NOT EXISTS lostcore_sessions_expiry ON lostcore_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS lostcore_admin_sessions (
      token_digest CHAR(64) PRIMARY KEY,
      expires_at TIMESTAMPTZ NOT NULL
    );
    CREATE INDEX IF NOT EXISTS lostcore_admin_sessions_expiry ON lostcore_admin_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS lostcore_profiles (
      user_id TEXT PRIMARY KEY REFERENCES lostcore_users(id) ON DELETE CASCADE,
      display_name VARCHAR(32) NOT NULL,
      bio VARCHAR(350) NOT NULL DEFAULT '',
      avatar_data BYTEA,
      avatar_mime TEXT,
      banner_data BYTEA,
      banner_mime TEXT,
      profile_effect TEXT NOT NULL DEFAULT 'none',
      custom_status VARCHAR(80) NOT NULL DEFAULT '',
      pronouns VARCHAR(40) NOT NULL DEFAULT '',
      avatar_frame TEXT NOT NULL DEFAULT 'circle',
      banner_effect TEXT NOT NULL DEFAULT 'grid',
      avatar_decoration TEXT NOT NULL DEFAULT 'none',
      name_font TEXT NOT NULL DEFAULT 'clean',
      card_style TEXT NOT NULL DEFAULT 'classic',
      accent_style TEXT NOT NULL DEFAULT 'silver',
      member_title VARCHAR(32) NOT NULL DEFAULT '',
      profile_quote VARCHAR(120) NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS custom_status VARCHAR(80) NOT NULL DEFAULT '';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS pronouns VARCHAR(40) NOT NULL DEFAULT '';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS avatar_frame TEXT NOT NULL DEFAULT 'circle';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS banner_effect TEXT NOT NULL DEFAULT 'grid';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS avatar_decoration TEXT NOT NULL DEFAULT 'none';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS name_font TEXT NOT NULL DEFAULT 'clean';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS card_style TEXT NOT NULL DEFAULT 'classic';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS accent_style TEXT NOT NULL DEFAULT 'silver';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS member_title VARCHAR(32) NOT NULL DEFAULT '';
    ALTER TABLE lostcore_profiles ADD COLUMN IF NOT EXISTS profile_quote VARCHAR(120) NOT NULL DEFAULT '';
    CREATE TABLE IF NOT EXISTS lostcore_messages (
      message_id BIGSERIAL PRIMARY KEY,
      sender_id TEXT NOT NULL REFERENCES lostcore_users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      channel_name TEXT NOT NULL DEFAULT 'chat',
      attachment_data BYTEA,
      attachment_mime TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE lostcore_messages ADD COLUMN IF NOT EXISTS channel_name TEXT NOT NULL DEFAULT 'chat';
    ALTER TABLE lostcore_messages ADD COLUMN IF NOT EXISTS attachment_data BYTEA;
    ALTER TABLE lostcore_messages ADD COLUMN IF NOT EXISTS attachment_mime TEXT;
    CREATE INDEX IF NOT EXISTS lostcore_messages_recent ON lostcore_messages(message_id DESC);
    CREATE INDEX IF NOT EXISTS lostcore_messages_channel_recent ON lostcore_messages(channel_name,message_id DESC);
    CREATE TABLE IF NOT EXISTS lostcore_rate_limits (
      key_digest CHAR(64) PRIMARY KEY,
      window_started TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL
    );
  `).catch(error => { schemaReady = undefined; throw error; });
  await schemaReady;
  return pool;
}

function encryptProfile(profile) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', subkey('profile-encryption'), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(profile), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}
function decryptProfile(payload) {
  const iv = payload.subarray(0, 12), tag = payload.subarray(12, 28), body = payload.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', subkey('profile-encryption'), iv);
  decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8'));
}
function encryptImage(data) {
  if (!data) return null;
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', subkey('profile-image-encryption'), iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
}
function decryptImage(payload) {
  if (!payload) return null;
  const iv = payload.subarray(0, 12), tag = payload.subarray(12, 28), encrypted = payload.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', subkey('profile-image-encryption'), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

export async function hashPassword(password) {
  const salt = randomBytes(16), hash = Buffer.from(await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }));
  return { salt, hash };
}
export async function checkPassword(password, salt, expected) {
  const actual = Buffer.from(await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function checkAdminKey(candidate) {
  const configured = process.env.ADMIN_KEY;
  if (!configured) throw new Error('Missing required environment variable: ADMIN_KEY');
  const providedBytes = Buffer.from(String(candidate || ''), 'utf8');
  const configuredBytes = Buffer.from(configured, 'utf8');
  if (configuredBytes.length < 32) throw new Error('ADMIN_KEY must contain at least 32 characters.');
  if (providedBytes.length !== configuredBytes.length) {
    const padded = Buffer.alloc(configuredBytes.length);
    providedBytes.copy(padded, 0, 0, configuredBytes.length);
    timingSafeEqual(padded, configuredBytes);
    return false;
  }
  return timingSafeEqual(providedBytes, configuredBytes);
}

export async function createUser(db, { id, username, accountNumber, salt, hash }) {
  await db.query('INSERT INTO lostcore_users(id,username_digest,account_number,password_salt,password_hash,profile_cipher) VALUES($1,$2,$3,$4,$5,$6)', [id, usernameDigest(username), accountNumber, salt, hash, encryptProfile({ username, accountNumber })]);
}
export async function findUser(db, username, accountNumber) {
  const result = await db.query('SELECT id,password_salt,password_hash,profile_cipher FROM lostcore_users WHERE username_digest=$1 AND account_number=$2', [usernameDigest(username), accountNumber]);
  if (!result.rowCount) return null;
  return { ...result.rows[0], ...decryptProfile(result.rows[0].profile_cipher) };
}
export async function memberProfile(db, userId, username, includeImages = true) {
  await db.query('INSERT INTO lostcore_profiles(user_id,display_name) VALUES($1,$2) ON CONFLICT(user_id) DO NOTHING', [userId, username]);
  const result = await db.query(`SELECT display_name,bio,custom_status,pronouns,avatar_frame,banner_effect,avatar_decoration,name_font,card_style,accent_style,member_title,profile_quote,${includeImages ? 'avatar_data,avatar_mime,banner_data,banner_mime,' : ''}profile_effect,updated_at FROM lostcore_profiles WHERE user_id=$1`, [userId]);
  const row = result.rows[0];
  if (includeImages) {
    row.avatar_data = decryptImage(row.avatar_data);
    row.banner_data = decryptImage(row.banner_data);
  }
  return row;
}
export async function profileByMemberNumber(db, accountNumber) {
  const result = await db.query(`SELECT u.id,u.account_number,u.profile_cipher,p.display_name,p.bio,p.profile_effect,p.custom_status,p.pronouns,p.avatar_frame,p.banner_effect,p.avatar_decoration,p.name_font,p.card_style,p.accent_style,p.member_title,p.profile_quote,p.updated_at
    FROM lostcore_users u LEFT JOIN lostcore_profiles p ON p.user_id=u.id
    WHERE u.account_number=$1 AND u.username_digest IS NOT NULL`, [accountNumber]);
  if (!result.rowCount) return null;
  const row = result.rows[0];
  const identity = decryptProfile(row.profile_cipher);
  return { id: row.id, accountNumber: Number(row.account_number), username: identity.username, displayName: row.display_name || identity.username, bio: row.bio || '', status: row.custom_status || '', pronouns: row.pronouns || '', frame: row.avatar_frame || 'circle', bannerEffect: row.banner_effect || 'grid', decoration: row.avatar_decoration || 'none', nameFont: row.name_font || 'clean', cardStyle: row.card_style || 'classic', accent: row.accent_style || 'silver', memberTitle: row.member_title || '', quote: row.profile_quote || '', effect: row.profile_effect || 'none', updatedAt: row.updated_at || null };
}
export async function updateMemberProfile(db, userId, { displayName, bio, status, pronouns, frame, bannerEffect, decoration, nameFont, cardStyle, accent, memberTitle, quote, effect, avatar, banner }) {
  await db.query(`INSERT INTO lostcore_profiles(user_id,display_name,bio,avatar_data,avatar_mime,banner_data,banner_mime,profile_effect,custom_status,pronouns,avatar_frame,banner_effect,avatar_decoration,name_font,card_style,accent_style,member_title,profile_quote)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
    ON CONFLICT(user_id) DO UPDATE SET display_name=EXCLUDED.display_name,bio=EXCLUDED.bio,
      avatar_data=CASE WHEN $19 THEN EXCLUDED.avatar_data ELSE lostcore_profiles.avatar_data END,
      avatar_mime=CASE WHEN $19 THEN EXCLUDED.avatar_mime ELSE lostcore_profiles.avatar_mime END,
      banner_data=CASE WHEN $20 THEN EXCLUDED.banner_data ELSE lostcore_profiles.banner_data END,
      banner_mime=CASE WHEN $20 THEN EXCLUDED.banner_mime ELSE lostcore_profiles.banner_mime END,
      profile_effect=EXCLUDED.profile_effect,custom_status=EXCLUDED.custom_status,pronouns=EXCLUDED.pronouns,
      avatar_frame=EXCLUDED.avatar_frame,banner_effect=EXCLUDED.banner_effect,avatar_decoration=EXCLUDED.avatar_decoration,
      name_font=EXCLUDED.name_font,card_style=EXCLUDED.card_style,accent_style=EXCLUDED.accent_style,
      member_title=EXCLUDED.member_title,profile_quote=EXCLUDED.profile_quote,updated_at=NOW()`,
  [userId, displayName, bio, avatar === undefined ? null : encryptImage(avatar?.data), avatar?.mime || null, banner === undefined ? null : encryptImage(banner?.data), banner?.mime || null, effect, status, pronouns, frame, bannerEffect, decoration, nameFont, cardStyle, accent, memberTitle, quote, avatar !== undefined, banner !== undefined]);
}
export async function profileImage(db, accountNumber, kind) {
  const column = kind === 'banner' ? 'banner' : 'avatar';
  const result = await db.query(`SELECT p.${column}_data AS data,p.${column}_mime AS mime
    FROM lostcore_profiles p JOIN lostcore_users u ON u.id=p.user_id
    WHERE u.account_number=$1 AND u.username_digest IS NOT NULL`, [accountNumber]);
  const row = result.rows[0];
  return row?.data ? { ...row, data: decryptImage(row.data) } : row || null;
}
export async function recentMessages(db, channel, after, limit = 60) {
  const result = after
    ? await db.query(`SELECT m.message_id,m.sender_id,m.content,m.attachment_mime,m.created_at,u.account_number,u.profile_cipher,p.display_name,p.profile_effect,p.pronouns,p.custom_status,p.avatar_frame,p.avatar_decoration,p.name_font,p.card_style,p.accent_style,p.member_title,p.profile_quote
      FROM lostcore_messages m JOIN lostcore_users u ON u.id=m.sender_id LEFT JOIN lostcore_profiles p ON p.user_id=u.id
      WHERE m.channel_name=$1 AND m.message_id>$2 ORDER BY m.message_id ASC LIMIT $3`, [channel, after, limit])
    : await db.query(`SELECT m.message_id,m.sender_id,m.content,m.attachment_mime,m.created_at,u.account_number,u.profile_cipher,p.display_name,p.profile_effect,p.pronouns,p.custom_status,p.avatar_frame,p.avatar_decoration,p.name_font,p.card_style,p.accent_style,p.member_title,p.profile_quote
      FROM (SELECT * FROM lostcore_messages WHERE channel_name=$1 ORDER BY message_id DESC LIMIT $2) m
      JOIN lostcore_users u ON u.id=m.sender_id LEFT JOIN lostcore_profiles p ON p.user_id=u.id
      ORDER BY m.message_id ASC`, [channel, limit]);
  return result.rows.map(row => {
    const identity = decryptProfile(row.profile_cipher);
    return { id: String(row.message_id), content: row.content, createdAt: row.created_at, attachment: row.attachment_mime ? `/api/chat-attachment?id=${row.message_id}` : null, sender: { username: identity.username, displayName: row.display_name || identity.username, accountNumber: Number(row.account_number), effect: row.profile_effect || 'none', pronouns: row.pronouns || '', status: row.custom_status || '', frame: row.avatar_frame || 'circle', decoration: row.avatar_decoration || 'none', nameFont: row.name_font || 'clean', cardStyle: row.card_style || 'classic', accent: row.accent_style || 'silver', memberTitle: row.member_title || '', quote: row.profile_quote || '' } };
  });
}
export async function insertMessage(db, userId, { channel, content, attachment }) {
  const result = await db.query('INSERT INTO lostcore_messages(sender_id,content,channel_name,attachment_data,attachment_mime) VALUES($1,$2,$3,$4,$5) RETURNING message_id,created_at,attachment_mime', [userId, content, channel, attachment ? encryptImage(attachment.data) : null, attachment?.mime || null]);
  return { id: String(result.rows[0].message_id), createdAt: result.rows[0].created_at, attachment: result.rows[0].attachment_mime ? `/api/chat-attachment?id=${result.rows[0].message_id}` : null };
}
export async function chatAttachment(db, messageId) {
  const result = await db.query("SELECT attachment_data,attachment_mime FROM lostcore_messages WHERE message_id=$1 AND channel_name='photos'", [messageId]);
  const row = result.rows[0];
  return row?.attachment_data ? { data: decryptImage(row.attachment_data), mime: row.attachment_mime } : null;
}
export async function findLegacyUser(db, email) {
  const result = await db.query('SELECT id,email_digest,password_salt,password_hash,profile_cipher,username_digest,account_number FROM lostcore_users WHERE email_digest=$1', [emailDigest(email)]);
  if (!result.rowCount) return null;
  return { ...result.rows[0], ...decryptProfile(result.rows[0].profile_cipher) };
}
export async function convertLegacyUser(db, user, { username, accountNumber }) {
  const result = await db.query(`UPDATE lostcore_users SET username_digest=$1,account_number=$2,profile_cipher=$3
    WHERE id=$4 AND username_digest IS NULL AND account_number IS NULL RETURNING id`, [usernameDigest(username), accountNumber, encryptProfile({ username, accountNumber }), user.id]);
  return result.rowCount === 1;
}

export function readSessionToken(req) {
  if (req.cookies?.lostcore_session) return req.cookies.lostcore_session;
  const match = /(?:^|;\s*)lostcore_session=([a-f\d]+)/i.exec(req.headers.cookie || '');
  return match?.[1] || null;
}
export function setSessionCookie(res, token, maxAge = SESSION_DAYS * 86400) {
  res.setHeader('Set-Cookie', `lostcore_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`);
}
function readAdminToken(req) {
  if (req.cookies?.lostcore_admin) return req.cookies.lostcore_admin;
  const match = /(?:^|;\s*)lostcore_admin=([a-f\d]+)/i.exec(req.headers.cookie || '');
  return match?.[1] || null;
}
function setAdminCookie(res, token, maxAge = ADMIN_SESSION_HOURS * 3600) {
  res.setHeader('Set-Cookie', `lostcore_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`);
}
export async function startAdminSession(db, res) {
  const token = randomBytes(32).toString('hex');
  await db.query('DELETE FROM lostcore_admin_sessions WHERE expires_at <= NOW()');
  await db.query('INSERT INTO lostcore_admin_sessions(token_digest,expires_at) VALUES($1,NOW()+($2 * INTERVAL \'1 hour\'))', [tokenDigest(token), ADMIN_SESSION_HOURS]);
  setAdminCookie(res, token);
}
export async function currentAdmin(db, req) {
  const token = readAdminToken(req);
  if (!token) return false;
  const result = await db.query('SELECT 1 FROM lostcore_admin_sessions WHERE token_digest=$1 AND expires_at>NOW()', [tokenDigest(token)]);
  return result.rowCount === 1;
}
export async function endAdminSession(db, req, res) {
  const token = readAdminToken(req);
  if (token) await db.query('DELETE FROM lostcore_admin_sessions WHERE token_digest=$1', [tokenDigest(token)]);
  setAdminCookie(res, '', 0);
}
export async function startSession(db, userId, res) {
  const token = randomBytes(32).toString('hex');
  await db.query('DELETE FROM lostcore_sessions WHERE expires_at <= NOW()');
  await db.query('INSERT INTO lostcore_sessions(token_digest,user_id,expires_at) VALUES($1,$2,NOW()+($3 * INTERVAL \'1 day\'))', [tokenDigest(token), userId, SESSION_DAYS]);
  setSessionCookie(res, token);
}
export async function currentUser(db, req) {
  const token = readSessionToken(req);
  if (!token) return null;
  const result = await db.query(`SELECT u.id,u.profile_cipher FROM lostcore_sessions s JOIN lostcore_users u ON u.id=s.user_id
    WHERE s.token_digest=$1 AND s.expires_at>NOW() AND u.username_digest IS NOT NULL AND u.account_number IS NOT NULL`, [tokenDigest(token)]);
  if (!result.rowCount) return null;
  return { id: result.rows[0].id, ...decryptProfile(result.rows[0].profile_cipher) };
}
export async function endSession(db, req, res) {
  const token = readSessionToken(req);
  if (token) await db.query('DELETE FROM lostcore_sessions WHERE token_digest=$1', [tokenDigest(token)]);
  setSessionCookie(res, '', 0);
}

export async function enforceRateLimit(db, req, identity, memberLimit = 12, ipLimit = 40) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const keys = [`member:${ip}:${identity}`, `ip:${ip}`];
  const limits = [memberLimit, ipLimit];
  for (let i = 0; i < keys.length; i++) {
    const digest = createHmac('sha256', subkey('rate-limits')).update(keys[i]).digest('hex');
    const result = await db.query(`INSERT INTO lostcore_rate_limits(key_digest,window_started,attempts) VALUES($1,NOW(),1)
      ON CONFLICT(key_digest) DO UPDATE SET
      attempts=CASE WHEN lostcore_rate_limits.window_started < NOW()-INTERVAL '1 minute' THEN 1 ELSE lostcore_rate_limits.attempts+1 END,
      window_started=CASE WHEN lostcore_rate_limits.window_started < NOW()-INTERVAL '1 minute' THEN NOW() ELSE lostcore_rate_limits.window_started END
      RETURNING attempts`, [digest]);
    if (Number(result.rows[0].attempts) > limits[i]) return false;
  }
  return true;
}
