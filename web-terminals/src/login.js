import { AuthApi, StaffAuth, warmServer } from './api.js';
import { PORTALS, canOpen } from './portals.js';

const key = new URLSearchParams(location.search).get('portal');
const portal = PORTALS[key];
if (!portal) location.replace('/');

const form = document.getElementById('login-form');
const errorMessage = document.getElementById('login-error');
const submit = document.getElementById('login-submit-btn');

document.title = portal.title + ' sign-in | Happy Mart';
document.getElementById('directory-title').textContent = portal.title;
document.getElementById('portal-intro').textContent = portal.intro;
document.getElementById('portal-note').textContent = portal.note;
document.getElementById('login-title').textContent = portal.title + ' sign-in';

function renderAccount() {
  const user = StaffAuth.getUser();
  const allowed = user && canOpen(user.role, portal);
  document.getElementById('login-card').classList.toggle('hidden', Boolean(allowed));
  document.getElementById('logged-in-card').classList.toggle('hidden', !allowed);
  if (!allowed) {
    void warmServer();
    return;
  }
  document.getElementById('user-display-name').textContent = user.name || user.email;
  const link = document.createElement('a');
  link.href = portal.path;
  link.textContent = 'Open ' + portal.title;
  document.getElementById('station-links').replaceChildren(link);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  errorMessage.classList.add('hidden');
  submit.disabled = true;
  const status = document.getElementById('login-status');
  status.textContent = 'Connecting to the store server…';
  submit.textContent = 'Signing in…';
  try {
    const { user } = await AuthApi.login(form.elements['login-email'].value.trim(), form.elements['login-password'].value, portal.request, message => { status.textContent = message; });
    if (!canOpen(user.role, portal)) {
      StaffAuth.clearCredentials();
      throw new Error('This account cannot access the ' + portal.title + '.');
    }
    window.location.assign(portal.path);
  } catch (error) {
    errorMessage.textContent = error.message || 'Sign-in failed. Please try again.';
    errorMessage.classList.remove('hidden');
  } finally {
    status.textContent = '';
    submit.disabled = false;
    submit.textContent = 'Sign in';
  }
});

document.getElementById('logout-btn').addEventListener('click', () => {
  StaffAuth.clearCredentials();
  form.reset();
  renderAccount();
  form.elements['login-email'].focus();
});
renderAccount();
