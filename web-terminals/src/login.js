import { AuthApi, StaffAuth, StaffRoles } from './api.js';

// DOM Elements
const authStateContainer = document.getElementById('auth-state-container');
const loginCard = document.getElementById('login-card');
const loggedInCard = document.getElementById('logged-in-card');

const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('login-email');
const passwordInput = document.getElementById('login-password');
const roleSelect = document.getElementById('login-role');
const submitBtn = document.getElementById('login-submit-btn');
const loginError = document.getElementById('login-error');
const loginErrorText = document.getElementById('login-error-text');

// Quick Demo Fill Buttons
const fillAdminBtn = document.getElementById('fill-admin-btn');
const fillCashierBtn = document.getElementById('fill-cashier-btn');
const fillGuardBtn = document.getElementById('fill-guard-btn');

// Logged In Card Elements
const userDisplayName = document.getElementById('user-display-name');
const userDisplayEmail = document.getElementById('user-display-email');
const userRoleBadge = document.getElementById('user-role-badge');
const launchStationBtn = document.getElementById('launch-station-btn');
const switchAccountBtn = document.getElementById('switch-account-btn');
const logoutBtn = document.getElementById('logout-btn');
const headerLogoutBtn = document.getElementById('header-logout-btn');
const headerUserChip = document.getElementById('header-user-chip');

// Predefined Demo Credentials
const DEMO_CREDENTIALS = {
  ADMIN: {
    email: 'admin@happymart.pk',
    password: 'admin',
    role: StaffRoles.ADMIN,
    name: 'Store Administrator'
  },
  CASHIER: {
    email: 'cashier@happymart.pk',
    password: 'cashier',
    role: StaffRoles.CASHIER,
    name: 'Counter Cashier'
  },
  GATE_GUARD: {
    email: 'guard@happymart.pk',
    password: 'guard',
    role: StaffRoles.GATE_GUARD,
    name: 'Turnstile Security Guard'
  }
};

function renderAuthState() {
  const user = StaffAuth.getUser();

  if (user) {
    if (loginCard) loginCard.classList.add('hidden');
    if (loggedInCard) loggedInCard.classList.remove('hidden');

    if (userDisplayName) userDisplayName.textContent = user.name || 'Store Staff';
    if (userDisplayEmail) userDisplayEmail.textContent = user.email || 'staff@happymart.pk';
    
    if (userRoleBadge) {
      userRoleBadge.textContent = user.role;
      if (user.role === 'ADMIN' || user.role === 'STORE_MANAGER') {
        userRoleBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase bg-purple-100 text-purple-800 border border-purple-200';
      } else if (user.role === 'CASHIER') {
        userRoleBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase bg-blue-100 text-blue-800 border border-blue-200';
      } else {
        userRoleBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200';
      }
    }

    if (headerUserChip) {
      headerUserChip.classList.remove('hidden');
      const chipName = document.getElementById('header-user-name');
      const chipRole = document.getElementById('header-user-role');
      if (chipName) chipName.textContent = user.name || user.email;
      if (chipRole) chipRole.textContent = user.role;
    }

    if (launchStationBtn) {
      let targetHref = '/manager.html';
      let targetLabel = 'Launch Admin Command Center &rarr;';
      if (user.role === 'CASHIER') {
        targetHref = '/cashier.html';
        targetLabel = 'Launch Cashier Counter POS &rarr;';
      } else if (user.role === 'GATE_GUARD') {
        targetHref = '/guard.html';
        targetLabel = 'Launch Gate Security Station &rarr;';
      }
      launchStationBtn.href = targetHref;
      launchStationBtn.innerHTML = targetLabel;
    }
  } else {
    if (loginCard) loginCard.classList.remove('hidden');
    if (loggedInCard) loggedInCard.classList.add('hidden');
    if (headerUserChip) headerUserChip.classList.add('hidden');
  }
}

// Quick Fill Handlers
if (fillAdminBtn) {
  fillAdminBtn.addEventListener('click', () => {
    emailInput.value = DEMO_CREDENTIALS.ADMIN.email;
    passwordInput.value = DEMO_CREDENTIALS.ADMIN.password;
    roleSelect.value = StaffRoles.ADMIN;
    loginError.classList.add('hidden');
  });
}

if (fillCashierBtn) {
  fillCashierBtn.addEventListener('click', () => {
    emailInput.value = DEMO_CREDENTIALS.CASHIER.email;
    passwordInput.value = DEMO_CREDENTIALS.CASHIER.password;
    roleSelect.value = StaffRoles.CASHIER;
    loginError.classList.add('hidden');
  });
}

if (fillGuardBtn) {
  fillGuardBtn.addEventListener('click', () => {
    emailInput.value = DEMO_CREDENTIALS.GATE_GUARD.email;
    passwordInput.value = DEMO_CREDENTIALS.GATE_GUARD.password;
    roleSelect.value = StaffRoles.GATE_GUARD;
    loginError.classList.add('hidden');
  });
}

// Form Submission
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    const role = roleSelect.value;

    if (!email || !password) {
      loginErrorText.textContent = 'Please enter both your email address and password.';
      loginError.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      Authenticating...
    `;

    try {
      const data = await AuthApi.login(email, password, role);

      // Successfully authenticated
      renderAuthState();

      // Redirect directly to destination
      setTimeout(() => {
        if (data.user.role === 'CASHIER') {
          window.location.href = '/cashier.html';
        } else if (data.user.role === 'GATE_GUARD') {
          window.location.href = '/guard.html';
        } else {
          window.location.href = '/manager.html';
        }
      }, 400);

    } catch (err) {
      loginErrorText.textContent = err.message || 'Login failed. Please check your credentials.';
      loginError.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `Sign In & Launch Station &rarr;`;
    }
  });
}

// Logout & Switch Handlers
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    renderAuthState();
  });
}

if (headerLogoutBtn) {
  headerLogoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    renderAuthState();
  });
}

if (switchAccountBtn) {
  switchAccountBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    renderAuthState();
  });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  renderAuthState();
});
