const $ = selector => document.querySelector(selector);
const loader = $('#loader');
const app = $('#app');
const form = $('#auth-form');
const tabs = $('.tabs');
const notice = $('#notice');
const legacyForm = $('#legacy-form');
let mode = 'login';

function setMode(next) {
  mode = next;
  const signup = mode === 'signup';
  $('#tab-login').classList.toggle('active', !signup);
  $('#tab-signup').classList.toggle('active', signup);
  $('#tab-login').setAttribute('aria-selected', String(!signup));
  $('#tab-signup').setAttribute('aria-selected', String(signup));
  tabs.classList.toggle('signup', signup);
  $('#username-hint').hidden = !signup;
  $('#confirm-wrap').hidden = !signup;
  $('#password-meter').hidden = !signup;
  $('#confirm').required = signup;
  $('#password').autocomplete = signup ? 'new-password' : 'current-password';
  $('#form-title').innerHTML = signup ? 'Create your<br><em>membership.</em>' : 'Access your<br><em>account.</em>';
  $('#form-subtitle').textContent = signup ? 'Choose a username and an available member number.' : 'Sign in with your member details.';
  $('.submit-button span:first-child').textContent = signup ? 'Create member account' : 'Sign in securely';
  clearNotices();
}

function clearNotices() {
  notice.textContent = '';
  notice.className = 'notice';
  $('#legacy-notice').textContent = '';
  $('#legacy-notice').className = 'notice';
}

function showWelcome(user) {
  $('#auth').hidden = true;
  $('#welcome').hidden = false;
  const username = user.username || 'member';
  $('#welcome-name').textContent = username;
  $('#welcome-username').textContent = username;
  $('#welcome-number').textContent = String(user.accountNumber ?? user.account_number ?? '').padStart(6, '0');
  $('#account-initial').textContent = username[0]?.toUpperCase() || 'L';
}

async function api(path, data) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

function validMemberNumber(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 999999;
}

$('#tab-login').addEventListener('click', () => setMode('login'));
$('#tab-signup').addEventListener('click', () => setMode('signup'));

document.querySelectorAll('.show-password').forEach(button => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.target);
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.textContent = visible ? 'HIDE' : 'SHOW';
    button.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${button.dataset.target === 'confirm' ? 'confirmation password' : 'password'}`);
  });
});

$('#password').addEventListener('input', event => {
  const password = event.currentTarget.value;
  const meter = $('#password-meter');
  const strength = Number(password.length >= 12) + Number(password.length >= 16) + Number(/[A-Z]/.test(password) && /[a-z]/.test(password)) + Number(/[0-9\W]/.test(password));
  meter.dataset.strength = String(Math.min(4, strength));
  meter.querySelector('b').textContent = password.length < 12 ? 'MINIMUM 12 CHARACTERS' : ['','BASIC','FAIR','GOOD','STRONG'][Math.min(4, strength)];
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  clearNotices();
  const username = $('#username').value.trim();
  const accountNumber = Number($('#account-number').value);
  const password = $('#password').value;
  if (!validMemberNumber(accountNumber)) {
    notice.textContent = 'Enter a whole member number from 1 to 999999.';
    $('#account-number').focus();
    return;
  }
  if (mode === 'signup' && !/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username)) {
    notice.textContent = 'Use 3–24 characters: letters, numbers, periods, underscores, or hyphens.';
    $('#username').focus();
    return;
  }
  if (mode === 'signup' && password.length < 12) {
    notice.textContent = 'Choose a password with at least 12 characters.';
    $('#password').focus();
    return;
  }
  if (mode === 'signup' && password !== $('#confirm').value) {
    notice.textContent = 'Those passwords do not match.';
    $('#confirm').focus();
    return;
  }
  const button = $('#submit');
  const label = button.querySelector('span:first-child');
  button.disabled = true;
  label.textContent = mode === 'signup' ? 'Creating membership…' : 'Verifying member…';
  try {
    const result = await api(mode === 'signup' ? '/api/signup' : '/api/login', { username, accountNumber, password });
    showWelcome(result.user);
  } catch (error) {
    notice.textContent = error.message;
  } finally {
    button.disabled = false;
    label.textContent = mode === 'signup' ? 'Create member account' : 'Sign in securely';
  }
});

$('#legacy-toggle').addEventListener('click', () => {
  form.hidden = true;
  tabs.hidden = true;
  $('#legacy-toggle').hidden = true;
  $('.card-privacy').hidden = true;
  legacyForm.hidden = false;
  $('#legacy-email').focus();
  clearNotices();
});

$('#legacy-back').addEventListener('click', () => {
  legacyForm.hidden = true;
  form.hidden = false;
  tabs.hidden = false;
  $('#legacy-toggle').hidden = false;
  $('.card-privacy').hidden = false;
  clearNotices();
});

legacyForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearNotices();
  const username = $('#legacy-username').value.trim();
  const accountNumber = Number($('#legacy-number').value);
  const password = $('#legacy-password').value;
  if (!validMemberNumber(accountNumber)) {
    $('#legacy-notice').textContent = 'Enter a whole member number from 1 to 999999.';
    return;
  }
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,22}[a-zA-Z0-9])$/.test(username)) {
    $('#legacy-notice').textContent = 'Use a valid username with 3–24 allowed characters.';
    return;
  }
  const button = legacyForm.querySelector('.submit-button');
  button.disabled = true;
  button.querySelector('span:first-child').textContent = 'Converting account…';
  try {
    const result = await api('/api/upgrade', { email: $('#legacy-email').value.trim(), password, username, accountNumber });
    showWelcome(result.user);
  } catch (error) {
    $('#legacy-notice').textContent = error.message;
  } finally {
    button.disabled = false;
    button.querySelector('span:first-child').textContent = 'Convert account securely';
  }
});

$('#logout').addEventListener('click', async () => {
  const button = $('#logout');
  button.disabled = true;
  try {
    await api('/api/logout', {});
    $('#welcome').hidden = true;
    $('#auth').hidden = false;
    form.reset();
    legacyForm.reset();
    setMode('login');
  } catch {
    button.insertAdjacentText('afterend', ' Sign-out failed. Please try again.');
  } finally {
    button.disabled = false;
  }
});

async function boot() {
  try {
    const response = await fetch('/api/session', { cache: 'no-store' });
    const state = await response.json();
    await new Promise(resolve => setTimeout(resolve, 1550));
    app.hidden = false;
    loader.classList.add('done');
    if (state.authenticated && state.user?.username && (state.user.accountNumber || state.user.account_number)) showWelcome(state.user);
  } catch {
    await new Promise(resolve => setTimeout(resolve, 1550));
    app.hidden = false;
    loader.classList.add('done');
  }
}

boot();
