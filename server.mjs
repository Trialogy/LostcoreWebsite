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
const adminSessions = new Map();
const attempts = new Map();
let masterKey;
let users = [];
let messages = [];
let nextMessageId = 1n;
let messageSequence = 0;
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml' };

async function init() {
  await mkdir(dataDir, { recursive: true });
  try { masterKey = await readFile(keyPath); }
  catch { masterKey = randomBytes(32); await writeFile(keyPath, masterKey, { mode: 0o600, flag: 'wx' }); }
  try {
    const box = JSON.parse(await readFile(dbPath, 'utf8'));
    const decipher = createDecipheriv('aes-256-gcm', masterKey, Buffer.from(box.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(box.tag, 'base64'));
    const saved = JSON.parse(Buffer.concat([decipher.update(Buffer.from(box.data, 'base64')), decipher.final()]).toString());
    users = Array.isArray(saved) ? saved : (saved.users || []);
    messages = Array.isArray(saved) ? [] : (saved.messages || []);
    const newestMessage = messages.reduce((latest, item) => BigInt(item.id) > latest ? BigInt(item.id) : latest, 0n);
    nextMessageId = BigInt(Array.isArray(saved) ? '1' : (saved.nextMessageId || (newestMessage + 1n).toString()));
  } catch (e) { if (e.code !== 'ENOENT') throw new Error('Could not unlock local user database. Keep data/master.key safe and restore it alongside data/users.enc.'); }
}
async function persist() {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', masterKey, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify({ users, messages, nextMessageId:nextMessageId.toString() })), cipher.final()]);
  const tmp = dbPath + '.tmp';
  await writeFile(tmp, JSON.stringify({ iv:iv.toString('base64'), tag:cipher.getAuthTag().toString('base64'), data:data.toString('base64') }), { mode:0o600 });
  await chmod(tmp, 0o600); const { rename } = await import('node:fs/promises'); await rename(tmp, dbPath);
}
const json = (res, status, body, extra={}) => { res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer', 'X-Frame-Options':'DENY', 'Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'", ...extra }); res.end(JSON.stringify(body)); };
function cookie(res, value, maxAge=60*60*24*14) { const secure=process.env.NODE_ENV==='production'?'; Secure':''; res.setHeader('Set-Cookie', `lostcore_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`); }
function session(req) { const m = /(?:^|;\s*)lostcore_session=([a-f\d]+)/.exec(req.headers.cookie || ''); return m && sessions.get(m[1]); }
function adminCookie(res, value, maxAge=60*60*12) { const secure=process.env.NODE_ENV==='production'?'; Secure':''; res.setHeader('Set-Cookie', `lostcore_admin=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`); }
function adminSession(req) { const m = /(?:^|;\s*)lostcore_admin=([a-f\d]+)/i.exec(req.headers.cookie || ''); const found=m&&adminSessions.get(m[1]); if(found&&found.expiresAt>Date.now()) return found; if(m) adminSessions.delete(m[1]); return null; }
async function body(req, maxBytes=8192) { let text=''; for await (const chunk of req) { text += chunk; if (Buffer.byteLength(text)>maxBytes) throw Object.assign(new Error('Request too large'), { status:413 }); } return JSON.parse(text || '{}'); }
function rateLimit(req, res, key, limit=12) { const now=Date.now(), id=`${req.socket.remoteAddress}:${key}`; let a=attempts.get(id) || { count:0, since:now }; if(now-a.since>60000) a={count:0,since:now}; a.count++; attempts.set(id,a); if(a.count>limit){json(res,429,{error:'Too many attempts. Wait a minute and try again.'});return true;} return false; }
function signedInUser(req) { const s=session(req); return s&&users.find(u=>u.username===s.username&&Number(u.accountNumber)===Number(s.accountNumber)); }
function localProfile(user) { return {username:user.username,accountNumber:Number(user.accountNumber),displayName:user.displayName||user.username,bio:user.bio||'',status:user.status||'',pronouns:user.pronouns||'',frame:user.frame||'circle',bannerEffect:user.bannerEffect||'grid',decoration:user.decoration||'none',nameFont:user.nameFont||'clean',cardStyle:user.cardStyle||'classic',accent:user.accent||'silver',memberTitle:user.memberTitle||'',quote:user.quote||'',colorOne:user.colorOne||'#303033',colorTwo:user.colorTwo||'#111113',profileBackground:user.profileBackground||'gradient',gradientMotion:user.gradientMotion||'drift',borderStyle:user.borderStyle||'glow',ambientEffect:user.ambientEffect||'none',bannerMotion:user.bannerMotion||'static',avatar:user.avatar||null,banner:user.banner||null,effect:user.effect||'none'}; }
function readImage(value, label, maxBytes) {
  if(value===undefined) return undefined;
  if(value===null||value==='') return null;
  if(typeof value!=='string') throw Object.assign(new Error(`Invalid ${label} image.`),{status:400});
  const match=/^data:image\/(png|jpeg|webp);base64,([a-z\d+/]+=*)$/i.exec(value);
  if(!match) throw Object.assign(new Error(`${label} must be a PNG, JPEG, or WebP image.`),{status:400});
  const mime=`image/${match[1].toLowerCase()}`, data=Buffer.from(match[2],'base64');
  if(!data.length||data.length>maxBytes) throw Object.assign(new Error(`${label} image is too large.`),{status:400});
  const valid=mime==='image/png'?data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):mime==='image/jpeg'?data[0]===255&&data[1]===216&&data[2]===255:data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP';
  if(!valid) throw Object.assign(new Error(`${label} image data could not be verified.`),{status:400});
  return value;
}
function chatMessage(item, viewerNumber) {
  const author=users.find(u=>Number(u.accountNumber)===Number(item.senderNumber));
  const profile=author?localProfile(author):{username:'member',displayName:'Member',accountNumber:item.senderNumber,effect:'none'};
  return {id:item.id,content:item.deleted?'':item.content,createdAt:item.createdAt,attachment:!item.deleted&&item.attachment?`/api/chat-attachment?id=${item.id}`:null,deleted:!!item.deleted,editedAt:item.editedAt||null,replyTo:item.replyTo||null,reactions:(item.reactions||[]).filter(r=>r.accountNumbers?.length).map(r=>({emoji:r.emoji,count:r.accountNumbers.length,reactedByMe:r.accountNumbers.includes(Number(viewerNumber))})),sender:{username:profile.username,displayName:profile.displayName,accountNumber:profile.accountNumber,effect:profile.effect,pronouns:profile.pronouns,status:profile.status,frame:profile.frame,decoration:profile.decoration,nameFont:profile.nameFont,cardStyle:profile.cardStyle,accent:profile.accent,memberTitle:profile.memberTitle,quote:profile.quote,colorOne:profile.colorOne,colorTwo:profile.colorTwo,profileBackground:profile.profileBackground,gradientMotion:profile.gradientMotion,borderStyle:profile.borderStyle,ambientEffect:profile.ambientEffect,bannerMotion:profile.bannerMotion},channel:item.channel||'chat'};
}
async function route(req,res) {
  const url=new URL(req.url,'http://localhost');
  if (url.pathname==='/admin' || url.pathname==='/admin/') url.pathname='/admin.html';
  if (req.method==='GET' && url.pathname==='/healthz') return json(res,200,{ok:true});
  if (req.method==='GET' && url.pathname==='/api/session') { const s=session(req); const valid=!!(s?.username&&s?.accountNumber); return json(res,200,{authenticated:valid,user:valid?{username:s.username,accountNumber:s.accountNumber}:null}); }
  if(url.pathname==='/api/profile'){
    if(!['GET','PUT'].includes(req.method)) return json(res,405,{error:'Method not allowed.'},{Allow:'GET, PUT'});
    const user=signedInUser(req); if(!user) return json(res,401,{error:'Sign in to manage your profile.'});
    if(req.method==='GET') return json(res,200,{profile:localProfile(user)});
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host) return json(res,403,{error:'Request origin rejected.'});
    let b; try{b=await body(req,4*1024*1024)}catch(e){return json(res,e.status||400,{error:e.status?e.message:'Invalid request.'})}
    const displayName=String(b.displayName||'').trim(), bio=String(b.bio||'').trim(), effect=String(b.effect||'none'), status=String(b.status||'').trim(), pronouns=String(b.pronouns||'').trim(), frame=String(b.frame||'circle'), bannerEffect=String(b.bannerEffect||'grid'), decoration=String(b.decoration||'none'), nameFont=String(b.nameFont||'clean'), cardStyle=String(b.cardStyle||'classic'), accent=String(b.accent||'silver'), memberTitle=String(b.memberTitle||'').trim(), quote=String(b.quote||'').trim(), colorOne=String(b.colorOne||'#303033'), colorTwo=String(b.colorTwo||'#111113'), profileBackground=String(b.profileBackground||'gradient'), gradientMotion=String(b.gradientMotion||'drift'), borderStyle=String(b.borderStyle||'glow'), ambientEffect=String(b.ambientEffect||'none'), bannerMotion=String(b.bannerMotion||'static');
    if(!displayName||displayName.length>32) return json(res,400,{error:'Display name must be 1–32 characters.'});
    if(bio.length>350) return json(res,400,{error:'Bio must be 350 characters or fewer.'});
    if(status.length>80||pronouns.length>40) return json(res,400,{error:'Status or pronouns are too long.'});
    if(memberTitle.length>32||quote.length>120) return json(res,400,{error:'Profile title or quote is too long.'});
    if(!['none','halo','scanline','glitch','orbit','frost'].includes(effect)) return json(res,400,{error:'Choose an available profile effect.'});
    if(!['circle','rounded','square'].includes(frame)||!['grid','soft','scan','none'].includes(bannerEffect)) return json(res,400,{error:'Choose an available profile style.'});
    if(!['none','crest','laurel','diamond','halo','orbit'].includes(decoration)||!['clean','serif','mono','rounded'].includes(nameFont)||!['classic','compact','showcase'].includes(cardStyle)||!['silver','ash','charcoal'].includes(accent)) return json(res,400,{error:'Choose an available profile style.'});
    if(!/^#[0-9a-f]{6}$/i.test(colorOne)||!/^#[0-9a-f]{6}$/i.test(colorTwo)||!['solid','gradient'].includes(profileBackground)||!['none','drift','shimmer'].includes(gradientMotion)||!['solid','double','glow'].includes(borderStyle)||!['none','grain','spark'].includes(ambientEffect)) return json(res,400,{error:'Choose valid profile colors and effects.'});
    if(!['static','drift','shine'].includes(bannerMotion)) return json(res,400,{error:'Choose an available banner animation.'});
    let avatar,banner; try{avatar=readImage(b.avatar,'Avatar',700*1024);banner=readImage(b.banner,'Banner',1600*1024)}catch(e){return json(res,e.status||400,{error:e.message})}
    user.displayName=displayName; user.bio=bio; user.effect=effect; user.status=status; user.pronouns=pronouns; user.frame=frame; user.bannerEffect=bannerEffect; user.decoration=decoration; user.nameFont=nameFont; user.cardStyle=cardStyle; user.accent=accent; user.memberTitle=memberTitle; user.quote=quote; user.colorOne=colorOne; user.colorTwo=colorTwo; user.profileBackground=profileBackground; user.gradientMotion=gradientMotion; user.borderStyle=borderStyle; user.ambientEffect=ambientEffect; user.bannerMotion=bannerMotion;
    if(avatar!==undefined) user.avatar=avatar;
    if(banner!==undefined) user.banner=banner;
    await persist(); return json(res,200,{ok:true,profile:localProfile(user)});
  }
  if(url.pathname==='/api/member-profile'&&req.method==='GET'){
    if(!signedInUser(req)) return json(res,401,{error:'Sign in to view member profiles.'});
    const number=Number(url.searchParams.get('memberNumber'));
    if(!Number.isInteger(number)||number<1||number>999999) return json(res,400,{error:'Invalid member number.'});
    const user=users.find(u=>Number(u.accountNumber)===number); if(!user) return json(res,404,{error:'Member profile not found.'});
    return json(res,200,{profile:{...localProfile(user),effect:localProfile(user).effect}});
  }
  if(url.pathname==='/api/member-image'&&req.method==='GET'){
    if(!signedInUser(req)) return json(res,401,{error:'Sign in to view member images.'});
    const number=Number(url.searchParams.get('memberNumber')), kind=url.searchParams.get('kind')==='banner'?'banner':'avatar';
    const user=users.find(u=>Number(u.accountNumber)===number), value=user?.[kind];
    const match=value&&/^data:image\/(png|jpeg|webp);base64,([a-z\d+/]+=*)$/i.exec(value);
    if(!match) return json(res,404,{error:'Image not found.'});
    const mime=`image/${match[1].toLowerCase()}`, data=Buffer.from(match[2],'base64');
    res.writeHead(200,{'Content-Type':mime,'Cache-Control':'private, max-age=60','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}); return res.end(data);
  }
  if(url.pathname==='/api/chat-attachment'&&req.method==='GET'){
    if(!signedInUser(req)) return json(res,401,{error:'Sign in to view chat photos.'});
    const id=url.searchParams.get('id'), item=messages.find(m=>m.id===id&&m.channel==='photos'&&m.attachment);
    const match=item&&/^data:image\/(png|jpeg|webp);base64,([a-z\d+/]+=*)$/i.exec(item.attachment);
    if(!match) return json(res,404,{error:'Photo not found.'});
    const imageType=`image/${match[1].toLowerCase()}`, imageData=Buffer.from(match[2],'base64');
    res.writeHead(200,{'Content-Type':imageType,'Cache-Control':'private, max-age=60','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}); return res.end(imageData);
  }
  if(url.pathname==='/api/message'){
    if(!['PATCH','DELETE','POST'].includes(req.method)) return json(res,405,{error:'Method not allowed.'},{Allow:'PATCH, DELETE, POST'});
    const user=signedInUser(req); if(!user) return json(res,401,{error:'Sign in to manage chat messages.'});
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host) return json(res,403,{error:'Request origin rejected.'});
    if(rateLimit(req,res,`message-action:${user.accountNumber}`,120)) return;
    const id=url.searchParams.get('id'); if(!id||!/^\d{1,19}$/.test(id)) return json(res,400,{error:'Invalid message ID.'});
    let b={}; try{if(req.method!=='DELETE') b=await body(req,8192)}catch(e){return json(res,e.status||400,{error:e.status?e.message:'Invalid request.'})}
    const item=messages.find(m=>m.id===id); if(!item||item.deleted) return json(res,404,{error:'Message not found.'});
    const action=req.method==='PATCH'?'edit':req.method==='DELETE'?'delete':String(b.action||''), content=String(b.content??''), emoji=String(b.emoji||'');
    const allowed=new Set(['😀','😂','🥲','😮','😢','🔥','👍','👎','🎉','👀','🤍','🖤','🙌','✨','💯','🤝']);
    if(action!=='react'&&Number(item.senderNumber)!==Number(user.accountNumber)) return json(res,403,{error:'You can only edit or delete your own messages.'});
    if(action==='edit') { if(!content.trim()) return json(res,400,{error:'A message cannot be empty. Delete it instead.'}); item.content=content; item.editedAt=new Date().toISOString(); }
    else if(action==='delete') { item.deleted=true; item.content=''; item.attachment=null; item.editedAt=new Date().toISOString(); item.reactions=[]; }
    else if(action==='react') {
      if(!allowed.has(emoji)) return json(res,400,{error:'Choose an emoji from the reaction picker.'});
      item.reactions ||= []; let reaction=item.reactions.find(r=>r.emoji===emoji);
      if(!reaction){reaction={emoji,accountNumbers:[]};item.reactions.push(reaction)}
      reaction.accountNumbers ||= [];
      const idx=reaction.accountNumbers.indexOf(Number(user.accountNumber));
      if(idx>=0) reaction.accountNumbers.splice(idx,1); else reaction.accountNumbers.push(Number(user.accountNumber));
      item.reactions=item.reactions.filter(r=>r.accountNumbers.length);
    } else return json(res,400,{error:'Unknown message action.'});
    await persist(); return json(res,200,{ok:true});
  }
  if(url.pathname==='/api/chat'){
    if(!['GET','POST'].includes(req.method)) return json(res,405,{error:'Method not allowed.'},{Allow:'GET, POST'});
    const user=signedInUser(req); if(!user) return json(res,401,{error:'Sign in to use member chat.'});
    if(req.method==='GET'){
      const channel=url.searchParams.get('channel')||'chat', after=url.searchParams.get('after');
      if(!['chat','plan','photos'].includes(channel)) return json(res,400,{error:'Unknown member channel.'});
      if(after&&!/^\d{1,30}$/.test(after)) return json(res,400,{error:'Invalid message cursor.'});
      const list=after?messages.filter(m=>(m.channel||'chat')===channel&&BigInt(m.id)>BigInt(after)).slice(0,100):messages.filter(m=>(m.channel||'chat')===channel).slice(-60);
      return json(res,200,{messages:list.map(item=>chatMessage(item,user.accountNumber))});
    }
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host) return json(res,403,{error:'Request origin rejected.'});
    let b; try{b=await body(req,4*1024*1024)}catch(e){return json(res,e.status||400,{error:e.status?e.message:'Invalid request.'})}
    const content=String(b.content??''), channel=String(b.channel||'chat'), replyTo=b.replyTo==null?null:String(b.replyTo);
    if(!['chat','plan','photos'].includes(channel)) return json(res,400,{error:'Unknown member channel.'});
    let attachment; try{attachment=readImage(b.attachment,'Photo',2600*1024)}catch(e){return json(res,e.status||400,{error:e.message})}
    if(!content.trim()&&!attachment) return json(res,400,{error:'Write a message or attach a photo before sending.'});
    if(attachment&&channel!=='photos') return json(res,400,{error:'Photo attachments are available in the Photos channel.'});
    if(replyTo&&!messages.some(m=>m.id===replyTo&&!m.deleted&&(m.channel||'chat')===channel)) return json(res,400,{error:'That message is no longer available to reply to.'});
    if(rateLimit(req,res,`chat:${user.accountNumber}`,60)) return;
    const message={id:nextMessageId.toString(),senderNumber:Number(user.accountNumber),channel,content,attachment,replyTo,createdAt:new Date().toISOString(),reactions:[]}; nextMessageId++;
    messages.push(message); await persist(); return json(res,201,{ok:true,message:chatMessage(message,user.accountNumber)});
  }
  if (req.method==='GET' && url.pathname==='/api/admin-session') return json(res,200,{authenticated:!!adminSession(req)});
  if (req.method==='POST' && ['/api/admin-login','/api/admin-logout','/api/admin-users'].includes(url.pathname)) {
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return json(res,403,{error:'Request origin rejected.'});
    let b; try { b=await body(req); } catch(e) { return json(res,e.status||400,{error:e.status?e.message:'Invalid request.'}); }
    if(url.pathname==='/api/admin-login'){
      if(!process.env.ADMIN_KEY||Buffer.byteLength(process.env.ADMIN_KEY)<32) return json(res,503,{error:'Owner access is not configured. Set ADMIN_KEY to a random secret of at least 32 characters.'});
      if(rateLimit(req,res,'owner-admin-login')) return;
      const expected=Buffer.from(process.env.ADMIN_KEY), provided=Buffer.from(String(b.adminKey||''));
      let valid=false;
      if(provided.length===expected.length) valid=timingSafeEqual(provided,expected);
      else { const padded=Buffer.alloc(expected.length); provided.copy(padded,0,0,expected.length); timingSafeEqual(padded,expected); }
      if(!valid) return json(res,401,{error:'Owner key is incorrect.'});
      const token=randomBytes(32).toString('hex'); adminSessions.set(token,{expiresAt:Date.now()+12*60*60*1000}); adminCookie(res,token); return json(res,200,{ok:true});
    }
    if(url.pathname==='/api/admin-logout') { const match=/(?:^|;\s*)lostcore_admin=([a-f\d]+)/i.exec(req.headers.cookie||''); if(match) adminSessions.delete(match[1]); adminCookie(res,'',0); return json(res,200,{ok:true}); }
    if(!adminSession(req)) return json(res,401,{error:'Owner sign-in required.'});
    const username=String(b.username||'').trim(), normalized=username.toLowerCase(), accountNumber=Number(b.accountNumber), password=String(b.password||'');
    if(!/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username)) return json(res,400,{error:'Use a valid 3–24 character username.'});
    if(!Number.isInteger(accountNumber)||accountNumber<1||accountNumber>999999) return json(res,400,{error:'Enter a whole member number from 1 to 999999.'});
    if(password.length<12||password.length>256) return json(res,400,{error:'Use a password between 12 and 256 characters.'});
    if(rateLimit(req,res,`admin-create:${normalized}:${accountNumber}`)) return;
    if(users.some(u=>u.username?.toLowerCase()===normalized||Number(u.accountNumber)===accountNumber)) return json(res,409,{error:'That username or member number is already in use.'});
    const salt=randomBytes(16), hash=await scrypt(password,salt,64,{N:16384,r:8,p:1});
    users.push({username,accountNumber,salt:salt.toString('base64'),hash:Buffer.from(hash).toString('base64'),createdAt:new Date().toISOString()}); await persist();
    return json(res,201,{ok:true,user:{username,accountNumber}});
  }
  if (req.method==='POST' && ['/api/login','/api/logout'].includes(url.pathname)) {
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return json(res,403,{error:'Request origin rejected.'});
    let b; try { b=await body(req); } catch(e) { return json(res,e.status||400,{error:e.status?e.message:'Invalid request.'}); }
    if(url.pathname==='/api/logout'){ const s=session(req); if(s) sessions.delete(s.token); cookie(res,'',0); return json(res,200,{ok:true}); }
    const username=String(b.username||'').trim(), normalized=username.toLowerCase(), accountNumber=Number(b.accountNumber), password=String(b.password||'');
    const validUsername=/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username);
    const validNumber=Number.isInteger(accountNumber)&&accountNumber>=1&&accountNumber<=999999;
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
