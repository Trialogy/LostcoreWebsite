import http from 'node:http';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createCipheriv, createDecipheriv } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, chmod } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const scrypt = promisify(scryptCallback);
const root = fileURLToPath(new URL('.', import.meta.url));
const dataDir = process.env.LOSTCORE_DATA_DIR || join(root, 'data');
const keyPath = join(dataDir, 'master.key');
const dbPath = join(dataDir, 'users.enc');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const sessions = new Map();
const attempts = new Map();
let masterKey;
let users = [];
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml' };

async function init() {
  await mkdir(dataDir, { recursive: true });
  try { masterKey = await readFile(keyPath); }
  catch { masterKey = randomBytes(32); await writeFile(keyPath, masterKey, { mode: 0o600, flag: 'wx' }); }
  try {
    const box = JSON.parse(await readFile(dbPath, 'utf8'));
    const decipher = createDecipheriv('aes-256-gcm', masterKey, Buffer.from(box.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(box.tag, 'base64'));
    users = JSON.parse(Buffer.concat([decipher.update(Buffer.from(box.data, 'base64')), decipher.final()]).toString());
  } catch (e) { if (e.code !== 'ENOENT') throw new Error('Could not unlock local user database. Keep data/master.key safe and restore it alongside data/users.enc.'); }
}
async function persist() {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', masterKey, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(users)), cipher.final()]);
  const tmp = dbPath + '.tmp';
  await writeFile(tmp, JSON.stringify({ iv:iv.toString('base64'), tag:cipher.getAuthTag().toString('base64'), data:data.toString('base64') }), { mode:0o600 });
  await chmod(tmp, 0o600); const { rename } = await import('node:fs/promises'); await rename(tmp, dbPath);
}
const json = (res, status, body, extra={}) => { res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer', 'X-Frame-Options':'DENY', 'Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'", ...extra }); res.end(JSON.stringify(body)); };
function cookie(res, value, maxAge=60*60*24*14) { const secure=process.env.NODE_ENV==='production'?'; Secure':''; res.setHeader('Set-Cookie', `lostcore_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`); }
function session(req) { const m = /(?:^|;\s*)lostcore_session=([a-f\d]+)/.exec(req.headers.cookie || ''); return m && sessions.get(m[1]); }
async function body(req) { let text=''; for await (const chunk of req) { text += chunk; if (text.length > 8192) throw Object.assign(new Error('Request too large'), { status:413 }); } return JSON.parse(text || '{}'); }
function rateLimit(req, res, key) { const now=Date.now(), id=`${req.socket.remoteAddress}:${key}`; let a=attempts.get(id) || { count:0, since:now }; if(now-a.since>60000) a={count:0,since:now}; a.count++; attempts.set(id,a); if(a.count>12){json(res,429,{error:'Too many attempts. Wait a minute and try again.'});return true;} return false; }
async function route(req,res) {
  const url=new URL(req.url,'http://localhost');
  if (req.method==='GET' && url.pathname==='/healthz') return json(res,200,{ok:true});
  if (req.method==='GET' && url.pathname==='/api/session') { const s=session(req); const valid=!!(s?.username&&s?.accountNumber); return json(res,200,{authenticated:valid,user:valid?{username:s.username,accountNumber:s.accountNumber}:null}); }
  if (req.method==='POST' && ['/api/signup','/api/login','/api/logout','/api/upgrade'].includes(url.pathname)) {
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return json(res,403,{error:'Request origin rejected.'});
    let b; try { b=await body(req); } catch(e) { return json(res,e.status||400,{error:e.status?e.message:'Invalid request.'}); }
    if(url.pathname==='/api/logout'){ const s=session(req); if(s) sessions.delete(s.token); cookie(res,'',0); return json(res,200,{ok:true}); }
    const username=String(b.username||'').trim(), normalized=username.toLowerCase(), accountNumber=Number(b.accountNumber), password=String(b.password||'');
    const validUsername=/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username);
    const validNumber=Number.isInteger(accountNumber)&&accountNumber>=1&&accountNumber<=999999;
    if(url.pathname==='/api/signup'){
      if(!validUsername) return json(res,400,{error:'Use a valid 3–24 character username.'});
      if(!validNumber) return json(res,400,{error:'Enter a whole member number from 1 to 999999.'});
      if(password.length<12) return json(res,400,{error:'Use a password with at least 12 characters.'});
      if(password.length>256) return json(res,400,{error:'Password is too long.'});
      if(rateLimit(req,res,`${normalized}:${accountNumber}`)) return;
      if(users.some(u=>u.username?.toLowerCase()===normalized||Number(u.accountNumber)===accountNumber)) return json(res,409,{error:'That username or member number is already in use. Choose another.'});
      const salt=randomBytes(16), hash=await scrypt(password,salt,64,{N:16384,r:8,p:1});
      users.push({username,accountNumber,salt:salt.toString('base64'),hash:Buffer.from(hash).toString('base64'),createdAt:new Date().toISOString()}); await persist();
      const token=randomBytes(32).toString('hex'); sessions.set(token,{token,username,accountNumber}); cookie(res,token); return json(res,201,{ok:true,user:{username,accountNumber}});
    }
    if(url.pathname==='/api/upgrade'){
      const email=String(b.email||'').trim().toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!validUsername||!validNumber) return json(res,400,{error:'Enter valid existing account details and new member credentials.'});
      if(rateLimit(req,res,`legacy:${email}:${normalized}:${accountNumber}`)) return;
      const legacy=users.find(u=>u.email===email&&!u.username);
      const salt=legacy?Buffer.from(legacy.salt,'base64'):Buffer.alloc(16);
      const candidate=Buffer.from(await scrypt(password,salt,64,{N:16384,r:8,p:1}));
      if(!legacy||!timingSafeEqual(candidate,Buffer.from(legacy.hash,'base64'))) return json(res,401,{error:'Existing account details are incorrect.'});
      if(users.some(u=>u!==legacy&&(u.username?.toLowerCase()===normalized||Number(u.accountNumber)===accountNumber))) return json(res,409,{error:'That username or member number is already in use. Choose another.'});
      const converted={...legacy,username,accountNumber}; delete converted.email; delete converted.name;
      users=users.map(u=>u===legacy?converted:u); await persist();
      const token=randomBytes(32).toString('hex'); sessions.set(token,{token,username,accountNumber}); cookie(res,token); return json(res,200,{ok:true,user:{username,accountNumber}});
    }
    if(!validUsername||!validNumber||password.length>256) return json(res,401,{error:'Member details or password are incorrect.'});
    if(rateLimit(req,res,`${normalized}:${accountNumber}`)) return;
    const user=users.find(u=>u.username?.toLowerCase()===normalized&&Number(u.accountNumber)===accountNumber);
    const salt=user?Buffer.from(user.salt,'base64'):Buffer.alloc(16);
    const candidate=Buffer.from(await scrypt(password,salt,64,{N:16384,r:8,p:1}));
    if(!user||!timingSafeEqual(candidate,Buffer.from(user.hash,'base64'))) return json(res,401,{error:'Member details or password are incorrect.'});
    const token=randomBytes(32).toString('hex'); sessions.set(token,{token,username:user.username,accountNumber:user.accountNumber}); cookie(res,token); return json(res,200,{ok:true,user:{username:user.username,accountNumber:user.accountNumber}});
  }
  if(url.pathname.startsWith('/api/')) return json(res,404,{error:'Not found.'});
  const safePath=url.pathname==='/'?'/index.html':url.pathname;
  if(safePath.includes('..')) return json(res,400,{error:'Invalid path.'});
  try { const file=await readFile(join(root,'public',safePath)); res.writeHead(200,{'Content-Type':mime[extname(safePath)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}); return res.end(file); }
  catch { return json(res,404,{error:'Not found.'}); }
}
await init();
http.createServer((req,res)=>{ Promise.resolve(route(req,res)).catch(()=>json(res,500,{error:'Something went wrong. Please try again.'})); }).listen(port,host,()=>console.log(`Lostcore is ready at http://${host}:${port}`));
