import { initGateDashboard } from './gateDashboard.js';
import { StaffAuth } from './api.js';

const guardUser = StaffAuth.getUser();
if (!guardUser || (guardUser.role !== 'GATE_GUARD' && guardUser.role !== 'ADMIN' && guardUser.role !== 'STORE_MANAGER')) {
  window.location.replace('/index.html');
  throw new Error('Staff sign-in required');
}

const guardUserName = document.getElementById('guard-user-name');
if (guardUserName && guardUser) {
  guardUserName.textContent = guardUser.name || guardUser.email;
}

const guardLogoutBtn = document.getElementById('guard-logout-btn');
if (guardLogoutBtn) {
  guardLogoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    window.location.href = '/index.html';
  });
}

initGateDashboard(async () => {});
