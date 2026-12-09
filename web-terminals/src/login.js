import { AuthApi, StaffAuth } from './api.js';

const stations = [
  { name: 'Admin', path: '/admin.html', role: 'ADMIN' },
  { name: 'Cashier', path: '/cashier.html', role: 'CASHIER' },
  { name: 'Gate dashboard', path: '/guard.html', role: 'GATE_GUARD' },
  { name: 'Store manager', path: '/manager.html', role: 'STORE_MANAGER' },
  { name: 'Product catalog', path: '/products.html', role: 'STORE_MANAGER' },
];
const form = document.getElementById('login-form');
const errorMessage = document.getElementById('login-error');
const submit = document.getElementById('login-submit-btn');

function renderAccount() {
  const user = StaffAuth.getUser();
  document.getElementById('login-card').classList.toggle('hidden', Boolean(user));
  document.getElementById('logged-in-card').classList.toggle('hidden', !user);
  document.querySelector('.directory-intro').textContent = user
    ? 'Choose a terminal to continue.'
    : 'Sign in to open your assigned terminal.';
  if (!user) return;
  document.getElementById('user-display-name').textContent = user.name || user.email;
  const managesStore = ['ADMIN', 'STORE_MANAGER'].includes(user.role);
  const links = stations.filter(station => station.role === user.role || (managesStore && station.role !== 'ADMIN')).map(station => {
    const link = document.createElement('a');
    link.href = station.path;
    link.textContent = station.name;
    return link;
  });
  document.getElementById('station-links').replaceChildren(...links);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  errorMessage.classList.add('hidden');
  submit.disabled = true;
  submit.textContent = 'Signing in...';
  try {
    const { user } = await AuthApi.login(form.elements['login-email'].value.trim(), form.elements['login-password'].value);
    const primary = stations.find(station => station.role === user.role);
    window.location.assign(primary?.path || '/manager.html');
  } catch (error) {
    errorMessage.textContent = error.message || 'Sign-in failed. Please try again.';
    errorMessage.classList.remove('hidden');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Sign in';
  }
});

document.getElementById('logout-btn').addEventListener('click', () => {
  StaffAuth.clearCredentials();
  form.reset();
  errorMessage.classList.add('hidden');
  renderAccount();
  form.elements['login-email'].focus();
});
renderAccount();
