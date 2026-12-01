const $ = selector => document.querySelector(selector);
const ownerLogin = $('#owner-login');
const ownerPanel = $('#owner-panel');
const loginForm = $('#owner-login-form');
const createForm = $('#create-user-form');
let lastCreatedCredentials = '';

async function request(path, method = 'GET', data) {
  const response = await fetch(path, {
    method,
    cache: 'no-store',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

function showOwnerPanel(authenticated) {
  ownerLogin.hidden = authenticated;
  ownerPanel.hidden = !authenticated;
  if (authenticated) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setNotice(element, message, isError = true) {
  element.textContent = message;
  element.className = message ? `notice ${isError ? 'notice-error' : 'notice-success'}` : 'notice';
}

document.querySelectorAll('.show-password').forEach(button => {
  button.addEventListener('click', () => {
    const field = document.getElementById(button.dataset.target);
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    button.textContent = show ? 'HIDE' : 'SHOW';
    button.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${button.dataset.target === 'owner-key' ? 'owner key' : 'password'}`);
  });
});

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = loginForm.querySelector('.submit-button');
  const label = submit.querySelector('span:first-child');
  submit.disabled = true;
  label.textContent = 'Verifying owner…';
  setNotice($('#owner-login-notice'), '');
  try {
    await request('/api/admin-login', 'POST', { adminKey: $('#owner-key').value });
    $('#owner-key').value = '';
    showOwnerPanel(true);
  } catch (error) {
    setNotice($('#owner-login-notice'), error.message);
  } finally {
    submit.disabled = false;
    label.textContent = 'Verify owner access';
  }
});

createForm.addEventListener('submit', async event => {
  event.preventDefault();
  const username = $('#new-username').value.trim();
  const accountNumber = Number($('#new-account-number').value);
  const password = $('#new-password').value;
  const confirmation = $('#confirm-password').value;
  const notice = $('#create-notice');
  setNotice(notice, '');
  if (!Number.isInteger(accountNumber) || accountNumber < 1 || accountNumber > 999999) {
    setNotice(notice, 'Enter a whole member number from 1 to 999999.');
    $('#new-account-number').focus();
    return;
  }
  if (password.length < 12 || password.length > 256) {
    setNotice(notice, 'Use a password between 12 and 256 characters.');
    $('#new-password').focus();
    return;
  }
  if (password !== confirmation) {
    setNotice(notice, 'Those passwords do not match.');
    $('#confirm-password').focus();
    return;
  }
  const submit = $('#create-user-button');
  const label = submit.querySelector('span:first-child');
  submit.disabled = true;
  label.textContent = 'Creating member…';
  try {
    const result = await request('/api/admin-users', 'POST', { username, accountNumber, password });
    const memberNumber = String(result.user.accountNumber).padStart(6, '0');
    $('#created-username').textContent = result.user.username;
    $('#created-number').textContent = memberNumber;
    $('#created-password').textContent = password;
    lastCreatedCredentials = `Username: ${result.user.username}\nMember number: ${memberNumber}\nPassword: ${password}`;
    $('#created-record').hidden = false;
    createForm.reset();
    setNotice(notice, 'Member account created successfully.', false);
    $('#created-record').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    setNotice(notice, error.message);
  } finally {
    submit.disabled = false;
    label.textContent = 'Create member account';
  }
});

$('#copy-credentials').addEventListener('click', async event => {
  try {
    await navigator.clipboard.writeText(lastCreatedCredentials);
    event.currentTarget.innerHTML = 'COPIED <span>✓</span>';
  } catch {
    setNotice($('#create-notice'), 'Clipboard access is unavailable here. Select the credentials above to copy them.');
  }
});

function clearCreatedCredentials() {
  lastCreatedCredentials = '';
  $('#created-password').textContent = '';
  $('#created-record').hidden = true;
  $('#copy-credentials').innerHTML = 'COPY CREDENTIALS <span>▣</span>';
}

$('#dismiss-record').addEventListener('click', clearCreatedCredentials);

$('#owner-logout').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await request('/api/admin-logout', 'POST', {});
    clearCreatedCredentials();
    showOwnerPanel(false);
  } catch (error) {
    setNotice($('#create-notice'), error.message);
  } finally {
    button.disabled = false;
  }
});

async function boot() {
  try {
    const session = await request('/api/admin-session');
    showOwnerPanel(session.authenticated);
  } catch (error) {
    showOwnerPanel(false);
    setNotice($('#owner-login-notice'), error.message);
  }
}

boot();
