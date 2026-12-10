import QRCode from 'qrcode';
import { ManagerApi, StaffAuth } from './api.js';

if (!['ADMIN', 'STORE_MANAGER'].includes(StaffAuth.getUser()?.role)) {
  window.location.replace('/');
  throw new Error('Administrator access required');
}
const el = id => document.getElementById(id);
el('logout').onclick = () => { StaffAuth.clearCredentials(); window.location.assign('/'); };

async function loadStaff(preselect) {
  const { data } = await ManagerApi.getStaff();
  const accounts = data.filter(user => user.role !== 'ADMIN');
  const options = accounts.map(user => {
    const option = new Option((user.username || user.email) + ' (' + user.role + ')', user.id);
    option.dataset.role = user.role;
    return option;
  });
  const picker = el('staff-picker');
  picker.replaceChildren(...options);
  if (preselect) picker.value = preselect;
  el('save-access').disabled = !accounts.length;
  el('edit-role').value = picker.selectedOptions[0]?.dataset.role || 'CASHIER';
  if (!accounts.length) el('edit-status').textContent = 'No staff accounts yet.';
}
el('staff-picker').onchange = () => { el('edit-role').value = el('staff-picker').selectedOptions[0].dataset.role; };
el('edit-action').onchange = () => {
  const password = el('edit-action').value === 'password';
  el('role-label').hidden = password;
  el('password-label').hidden = !password;
  el('edit-password').required = password;
  el('edit-password').disabled = !password;
};
el('edit-action').onchange();

function handleForm(id, status, action) {
  const form = el(id);
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    el(status).textContent = '';
    try { await action(form); }
    catch (error) { el(status).textContent = error.message || 'Request failed.'; }
    finally { button.disabled = id === 'staff-edit' && !el('staff-picker').value; }
  };
}
handleForm('staff-create', 'create-status', async form => {
  const fields = new FormData(form);
  const { data } = await ManagerApi.createStaff({ name: fields.get('name'), email: fields.get('login'), password: fields.get('password'), role: fields.get('role') });
  form.reset();
  el('create-status').textContent = 'Account created for ' + (data.username || data.email) + '.';
  el('edit-status').textContent = '';
  await loadStaff(data.id);
});
handleForm('staff-edit', 'edit-status', async () => {
  const id = el('staff-picker').value;
  const change = el('edit-action').value === 'role' ? {role:el('edit-role').value} : {password:el('edit-password').value};
  await ManagerApi.updateStaffAccess(id, change);
  el('edit-password').value = '';
  el('edit-status').textContent = 'Staff access updated.';
  await loadStaff(id);
});
handleForm('qr-form', 'qr-status', async form => {
  const result = el('qr-result');
  result.hidden = true;
  const id = form.elements.session.value.trim();
  const { data } = await ManagerApi.sessionQr(id);
  if (!data.raw_qr_payload || data.is_redeemed) throw new Error('This receipt is unavailable or already used.');
  const image = await QRCode.toDataURL(data.raw_qr_payload, { width: 240, margin: 4 });
  if (form.elements.session.value.trim() !== id) return;
  result.querySelector('img').src = image;
  result.querySelector('figcaption').textContent = data.session_id;
  result.hidden = false;
});
el('qr-form').oninput = () => { el('qr-result').hidden = true; };
loadStaff().catch(error => { el('edit-status').textContent = error.message; });
