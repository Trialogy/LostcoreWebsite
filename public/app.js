const $ = selector => document.querySelector(selector);
const loader = $('#loader');
const app = $('#app');
const form = $('#auth-form');
const notice = $('#notice');

function clearNotices() {
  notice.textContent = '';
  notice.className = 'notice';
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

document.querySelectorAll('.show-password').forEach(button => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.target);
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.textContent = visible ? 'HIDE' : 'SHOW';
    button.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${button.dataset.target === 'confirm' ? 'confirmation password' : 'password'}`);
  });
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
  const button = $('#submit');
  const label = button.querySelector('span:first-child');
  button.disabled = true;
  label.textContent = 'Verifying member…';
  try {
    const result = await api('/api/login', { username, accountNumber, password });
    showWelcome(result.user);
  } catch (error) {
    notice.textContent = error.message;
  } finally {
    button.disabled = false;
    label.textContent = 'Sign in securely';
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
