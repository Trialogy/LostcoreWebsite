const $ = selector => document.querySelector(selector);
const app = $('#app');
const loader = $('#loader');
const loginForm = $('#auth-form');
const loginNotice = $('#notice');
const memberApp = $('#welcome');
const chatMessages = $('#messages');
const emojiItems = ['😀','😄','😁','😎','🥹','😂','🙂','😉','😍','🤔','🫡','😴','👋','🙌','👏','🤝','🖤','🤍','✨','🔥','💯','✅','❌','🎉','🚀','💬','☕','🌙','⭐','🫶','😅','😮','🤯','😢','🙏','💡','🎧','📌','⚡','🌿'];
let member = null;
let ownProfile = null;
let activeTab = 'home';
let chatLoaded = false;
let chatTimer = null;
let lastMessageId = '0';
let pendingAvatar;
let pendingBanner;
let hasPendingAvatar = false;
let hasPendingBanner = false;
let toastTimer;

async function request(path, method = 'GET', data) {
  const options = { method, cache: 'no-store', headers: {} };
  if (data !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

function showToast(message, error = false) {
  const toast = $('#app-toast');
  toast.textContent = message;
  toast.classList.toggle('toast-error', error);
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

function validMemberNumber(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 999999;
}

function setAvatar(img, fallback, source) {
  if (!source) {
    img.hidden = true;
    fallback.hidden = false;
    img.removeAttribute('src');
    return;
  }
  fallback.hidden = true;
  img.hidden = false;
  img.onerror = () => {
    img.hidden = true;
    fallback.hidden = false;
  };
  img.src = source;
}

function effectClass(node, effect) {
  node.classList.remove('profile-effect-none', 'profile-effect-halo', 'profile-effect-scanline', 'profile-effect-glitch');
  node.classList.add('profile-effect-' + (['none', 'halo', 'scanline', 'glitch'].includes(effect) ? effect : 'none'));
}

function applyProfile(profile) {
  ownProfile = profile;
  if (!member) return;
  const displayName = profile.displayName || member.username;
  const number = String(member.accountNumber).padStart(6, '0');
  $('#app-display-name').textContent = displayName;
  $('#app-member-number').textContent = '#' + number;
  $('#home-username').textContent = member.username;
  $('#home-bio-preview').textContent = profile.bio || 'Your private space is ready whenever you are.';
  $('#home-member-id').textContent = number;
  $('#home-banner-id').textContent = number;
  $('#settings-username').textContent = member.username;
  $('#settings-member-number').textContent = number;
  $('#account-detail-username').textContent = member.username;
  $('#account-detail-number').textContent = number;
  $('#chat-self-name').textContent = displayName;
  $('#home-avatar-fallback').textContent = displayName[0]?.toUpperCase() || 'L';
  $('#app-avatar-fallback').textContent = displayName[0]?.toUpperCase() || 'L';
  $('#chat-self-fallback').textContent = displayName[0]?.toUpperCase() || 'L';
  setAvatar($('#app-avatar'), $('#app-avatar-fallback'), profile.avatar);
  setAvatar($('#home-avatar'), $('#home-avatar-fallback'), profile.avatar);
  setAvatar($('#chat-self-avatar'), $('#chat-self-fallback'), profile.avatar);
  const banner = $('#home-banner');
  if (profile.banner) {
    banner.src = profile.banner;
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.removeAttribute('src');
  }
  document.querySelectorAll('.profile-shortcut,.large-avatar,.rail-avatar-button,.avatar-preview').forEach(node => effectClass(node, profile.effect));
  $('#profile-display-name').value = profile.displayName || member.username;
  $('#profile-bio').value = profile.bio || '';
  $('#bio-count').textContent = $('#profile-bio').value.length + ' / 350';
  $('#profile-effect').value = profile.effect || 'none';
  $('#avatar-preview').src = profile.avatar || '';
  $('#avatar-preview').hidden = !profile.avatar;
  $('#avatar-placeholder').hidden = !!profile.avatar;
  $('#banner-preview').src = profile.banner || '';
  $('#banner-preview').hidden = !profile.banner;
  $('#banner-placeholder').hidden = !!profile.banner;
}

async function loadOwnProfile() {
  try {
    const result = await request('/api/profile');
    applyProfile(result.profile);
  } catch (error) {
    showToast(error.message, true);
  }
}

function showMemberApp(user) {
  member = user;
  app.classList.add('member-view');
  $('#auth').hidden = true;
  memberApp.hidden = false;
  const number = String(user.accountNumber ?? user.account_number ?? '').padStart(6, '0');
  const username = user.username || 'Member';
  $('#app-display-name').textContent = username;
  $('#home-username').textContent = username;
  $('#home-member-id').textContent = number;
  $('#home-banner-id').textContent = number;
  $('#app-member-number').textContent = '#' + number;
  $('#settings-username').textContent = username;
  $('#settings-member-number').textContent = number;
  $('#account-detail-username').textContent = username;
  $('#account-detail-number').textContent = number;
  $('#chat-self-name').textContent = username;
  $('#home-avatar-fallback').textContent = username[0].toUpperCase();
  $('#app-avatar-fallback').textContent = username[0].toUpperCase();
  $('#chat-self-fallback').textContent = username[0].toUpperCase();
  const now = new Date();
  $('#home-welcome').textContent = 'Welcome,';
  $('#home-date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  switchTab('home');
  loadOwnProfile();
}

function revealHomepage() {
  const nodes = document.querySelectorAll('.tab-page.active .reveal:not(.revealed)');
  if (!('IntersectionObserver' in window)) {
    nodes.forEach(node => node.classList.add('revealed'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -25px 0px' });
  nodes.forEach(node => observer.observe(node));
}

function switchTab(tab) {
  if (!['home', 'chat', 'tools', 'apis', 'settings'].includes(tab)) return;
  activeTab = tab;
  document.querySelectorAll('[data-tab-button]').forEach(button => {
    const selected = button.dataset.tabButton === tab;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', String(selected));
  });
  document.querySelectorAll('.tab-page').forEach(page => {
    const selected = page.id === 'tab-' + tab;
    page.hidden = !selected;
    page.classList.toggle('active', selected);
  });
  clearTimeout(chatTimer);
  if (tab === 'chat') {
    loadChat();
    scheduleChatPoll();
  }
  revealHomepage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-tab-button]').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tabButton)));
document.querySelectorAll('[data-open-tab]').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.openTab)));
$('#profile-shortcut').addEventListener('click', () => openMemberProfile(member?.accountNumber));
$('#home-avatar-button').addEventListener('click', () => openMemberProfile(member?.accountNumber));
$('#chat-self-profile').addEventListener('click', () => openMemberProfile(member?.accountNumber));
$('#edit-profile-shortcut').addEventListener('click', () => switchTab('settings'));
$('#chat-profile-settings').addEventListener('click', () => switchTab('settings'));

async function openMemberProfile(memberNumber) {
  if (!memberNumber) return;
  const modal = $('#profile-modal');
  modal.hidden = false;
  $('#modal-display-name').textContent = 'Loading profile…';
  $('#modal-bio').textContent = '';
  try {
    const result = await request('/api/member-profile?memberNumber=' + encodeURIComponent(memberNumber));
    const profile = result.profile;
    const number = String(profile.accountNumber).padStart(6, '0');
    $('#modal-display-name').textContent = profile.displayName || profile.username;
    $('#modal-username').textContent = '@' + profile.username;
    $('#modal-member-id').textContent = '#' + number;
    $('#modal-bio').textContent = profile.bio || 'No profile bio yet.';
    effectClass($('.modal-avatar'), profile.effect);
    const imageBase = '/api/member-image?memberNumber=' + encodeURIComponent(memberNumber);
    setAvatar($('#modal-avatar'), $('#modal-avatar-fallback'), imageBase + '&kind=avatar');
    const banner = $('#modal-banner');
    banner.hidden = false;
    banner.src = imageBase + '&kind=banner';
    banner.onerror = () => { banner.hidden = true; };
    if (Number(memberNumber) === Number(member?.accountNumber) && ownProfile) {
      setAvatar($('#modal-avatar'), $('#modal-avatar-fallback'), ownProfile.avatar);
      if (ownProfile.banner) {
        banner.src = ownProfile.banner;
        banner.hidden = false;
      }
    }
  } catch (error) {
    $('#modal-display-name').textContent = 'Profile unavailable';
    $('#modal-bio').textContent = error.message;
  }
}

document.querySelectorAll('[data-close-profile]').forEach(button => button.addEventListener('click', () => { $('#profile-modal').hidden = true; }));
document.addEventListener('keydown', event => { if (event.key === 'Escape') $('#profile-modal').hidden = true; });

function memberImageUrl(accountNumber) {
  return '/api/member-image?memberNumber=' + encodeURIComponent(accountNumber) + '&kind=avatar';
}

function renderMessage(message) {
  const row = document.createElement('article');
  row.className = 'chat-message';
  const avatarButton = document.createElement('button');
  avatarButton.className = 'message-avatar profile-effect-' + (message.sender.effect || 'none');
  avatarButton.type = 'button';
  avatarButton.setAttribute('aria-label', 'Open ' + message.sender.displayName + ' profile');
  const fallback = document.createElement('span');
  fallback.textContent = (message.sender.displayName || message.sender.username || 'L')[0].toUpperCase();
  const image = document.createElement('img');
  image.alt = '';
  image.hidden = true;
  setAvatar(image, fallback, memberImageUrl(message.sender.accountNumber));
  avatarButton.append(image, fallback);
  avatarButton.addEventListener('click', () => openMemberProfile(message.sender.accountNumber));

  const body = document.createElement('div');
  body.className = 'message-body';
  const head = document.createElement('div');
  head.className = 'message-head';
  const author = document.createElement('button');
  author.type = 'button';
  author.className = 'message-author';
  author.textContent = message.sender.displayName || message.sender.username;
  author.addEventListener('click', () => openMemberProfile(message.sender.accountNumber));
  const number = document.createElement('span');
  number.className = 'message-member-number';
  number.textContent = '#' + String(message.sender.accountNumber).padStart(6, '0');
  const time = document.createElement('time');
  time.className = 'message-time';
  const created = new Date(message.createdAt);
  time.dateTime = created.toISOString();
  time.textContent = created.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  head.append(author, number, time);
  const content = document.createElement('div');
  content.className = 'message-content';
  content.textContent = message.content;
  body.append(head, content);
  row.append(avatarButton, body);
  chatMessages.append(row);
  $('#chat-welcome').hidden = true;
  if (BigInt(message.id) > BigInt(lastMessageId)) lastMessageId = message.id;
}

function updateConnection(message, bad = false) {
  const status = $('#chat-connection');
  status.querySelector('span').textContent = message;
  status.classList.toggle('connection-error', bad);
}

async function loadChat() {
  if (chatLoaded) return;
  chatLoaded = true;
  updateConnection('Connecting to the lounge…');
  try {
    const result = await request('/api/chat');
    chatMessages.replaceChildren();
    lastMessageId = '0';
    result.messages.forEach(renderMessage);
    if (result.messages.length && isNearBottom()) chatMessages.scrollTop = chatMessages.scrollHeight;
    updateConnection('Connected · messages sync automatically');
  } catch (error) {
    chatLoaded = false;
    updateConnection(error.message, true);
  }
}

function isNearBottom() {
  return chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 140;
}

async function pollChat() {
  if (activeTab !== 'chat' || !member) return;
  const wasNearBottom = isNearBottom();
  try {
    const result = await request('/api/chat?after=' + encodeURIComponent(lastMessageId));
    result.messages.forEach(renderMessage);
    if (wasNearBottom && result.messages.length) chatMessages.scrollTop = chatMessages.scrollHeight;
    updateConnection('Connected · messages sync automatically');
  } catch (error) {
    updateConnection('Reconnecting · ' + error.message, true);
  } finally {
    scheduleChatPoll();
  }
}

function scheduleChatPoll() {
  clearTimeout(chatTimer);
  if (activeTab === 'chat' && member) chatTimer = setTimeout(pollChat, chatLoaded ? 2800 : 700);
}

$('#chat-form').addEventListener('submit', async event => {
  event.preventDefault();
  const input = $('#chat-input');
  const content = input.value;
  if (!content.trim()) return;
  const button = $('.send-message');
  button.disabled = true;
  try {
    const result = await request('/api/chat', 'POST', { content });
    input.value = '';
    input.style.height = 'auto';
    const nearBottom = isNearBottom();
    renderMessage(result.message);
    if (nearBottom) chatMessages.scrollTop = chatMessages.scrollHeight;
    input.focus();
  } catch (error) {
    updateConnection(error.message, true);
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    scheduleChatPoll();
  }
});

$('#chat-input').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    $('#chat-form').requestSubmit();
  }
});
$('#chat-input').addEventListener('input', event => {
  const field = event.currentTarget;
  field.style.height = 'auto';
  field.style.height = Math.min(field.scrollHeight, 180) + 'px';
});

const picker = $('#emoji-picker');
emojiItems.forEach(emoji => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = emoji;
  button.setAttribute('aria-label', emoji);
  button.addEventListener('click', () => {
    const input = $('#chat-input');
    input.setRangeText(emoji, input.selectionStart, input.selectionEnd, 'end');
    input.focus();
    input.dispatchEvent(new Event('input'));
    picker.hidden = true;
  });
  picker.append(button);
});
$('#emoji-toggle').addEventListener('click', () => { picker.hidden = !picker.hidden; });
document.addEventListener('click', event => {
  if (!picker.hidden && !picker.contains(event.target) && !$('#emoji-toggle').contains(event.target)) picker.hidden = true;
});

function fileAsDataUrl(file, maxBytes, label) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return reject(new Error(label + ' must be a PNG, JPG, or WEBP image.'));
    if (file.size > maxBytes) return reject(new Error(label + ' is too large.'));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });
}

function setProfileNotice(message, error = false) {
  const el = $('#profile-notice');
  el.textContent = message;
  el.classList.toggle('notice-error', error);
}

$('#avatar-file').addEventListener('change', async event => {
  try {
    pendingAvatar = await fileAsDataUrl(event.target.files[0], 700 * 1024, 'Avatar');
    hasPendingAvatar = true;
    $('#avatar-preview').src = pendingAvatar || '';
    $('#avatar-preview').hidden = !pendingAvatar;
    $('#avatar-placeholder').hidden = !!pendingAvatar;
  } catch (error) { setProfileNotice(error.message, true); }
});
$('#banner-file').addEventListener('change', async event => {
  try {
    pendingBanner = await fileAsDataUrl(event.target.files[0], 1600 * 1024, 'Banner');
    hasPendingBanner = true;
    $('#banner-preview').src = pendingBanner || '';
    $('#banner-preview').hidden = !pendingBanner;
    $('#banner-placeholder').hidden = !!pendingBanner;
  } catch (error) { setProfileNotice(error.message, true); }
});
$('#remove-avatar').addEventListener('click', () => {
  pendingAvatar = null; hasPendingAvatar = true; $('#avatar-file').value = '';
  $('#avatar-preview').removeAttribute('src'); $('#avatar-preview').hidden = true; $('#avatar-placeholder').hidden = false;
});
$('#remove-banner').addEventListener('click', () => {
  pendingBanner = null; hasPendingBanner = true; $('#banner-file').value = '';
  $('#banner-preview').removeAttribute('src'); $('#banner-preview').hidden = true; $('#banner-placeholder').hidden = false;
});
$('#profile-bio').addEventListener('input', event => { $('#bio-count').textContent = event.currentTarget.value.length + ' / 350'; });
$('#profile-effect').addEventListener('change', event => {
  document.querySelectorAll('.profile-shortcut,.large-avatar,.rail-avatar-button,.avatar-preview').forEach(node => effectClass(node, event.target.value));
});
$('#profile-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#save-profile');
  button.disabled = true;
  button.textContent = 'Saving…';
  setProfileNotice('');
  const payload = { displayName: $('#profile-display-name').value.trim(), bio: $('#profile-bio').value.trim(), effect: $('#profile-effect').value };
  if (hasPendingAvatar) payload.avatar = pendingAvatar;
  if (hasPendingBanner) payload.banner = pendingBanner;
  try {
    const result = await request('/api/profile', 'PUT', payload);
    pendingAvatar = undefined; pendingBanner = undefined; hasPendingAvatar = false; hasPendingBanner = false;
    applyProfile(result.profile);
    setProfileNotice('Your profile is saved.');
    showToast('Profile updated.');
  } catch (error) {
    setProfileNotice(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Save changes →';
  }
});

document.querySelectorAll('[data-settings-section]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-settings-section]').forEach(item => item.classList.toggle('active', item === button));
    const profile = button.dataset.settingsSection === 'profile';
    $('#settings-profile-section').hidden = !profile;
    $('#settings-account-section').hidden = profile;
  });
});
$('#profile-shortcut').addEventListener('dblclick', () => switchTab('settings'));
$('#settings-logout').addEventListener('click', () => $('#logout').click());
$('#logout').addEventListener('click', async () => {
  const button = $('#logout');
  button.disabled = true;
  try {
    clearTimeout(chatTimer);
    await request('/api/logout', 'POST', {});
    member = null; ownProfile = null; chatLoaded = false; lastMessageId = '0';
    chatMessages.replaceChildren();
    $('#welcome').hidden = true; $('#auth').hidden = false; loginForm.reset();
    app.classList.remove('member-view');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    showToast(error.message || 'Sign-out failed. Please try again.', true);
  } finally { button.disabled = false; }
});

async function boot() {
  try {
    const response = await fetch('/api/session', { cache: 'no-store' });
    const state = await response.json();
    await new Promise(resolve => setTimeout(resolve, 1550));
    app.hidden = false; loader.classList.add('done');
    if (state.authenticated && state.user?.username && (state.user.accountNumber || state.user.account_number)) showMemberApp(state.user);
  } catch {
    await new Promise(resolve => setTimeout(resolve, 1550));
    app.hidden = false; loader.classList.add('done');
  }
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginNotice.textContent = '';
  const username = $('#username').value.trim();
  const accountNumber = Number($('#account-number').value);
  if (!validMemberNumber(accountNumber)) {
    loginNotice.textContent = 'Enter a whole member number from 1 to 999999.';
    $('#account-number').focus();
    return;
  }
  const submit = $('#submit');
  const label = submit.querySelector('span:first-child');
  submit.disabled = true; label.textContent = 'Verifying member…';
  try {
    const result = await request('/api/login', 'POST', { username, accountNumber, password: $('#password').value });
    showMemberApp(result.user);
  } catch (error) {
    loginNotice.textContent = error.message;
  } finally {
    submit.disabled = false; label.textContent = 'Sign in securely';
  }
});
boot();

