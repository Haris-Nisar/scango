// Happy Mart Unified Web API Client for Staff Terminals
import { toastSuccess, toastError } from './toast.js';
export const StaffRoles = {
  CASHIER: 'CASHIER',
  GATE_GUARD: 'GATE_GUARD',
  ADMIN: 'ADMIN'
};

// Staff Session & Auth Token Management
export const StaffAuth = {
  currentRole: localStorage.getItem('scango_staff_role') || null,
  currentUid: localStorage.getItem('scango_staff_uid') || null,
  currentEmail: localStorage.getItem('scango_staff_email') || null,
  currentName: localStorage.getItem('scango_staff_name') || null,
  token: localStorage.getItem('scango_staff_token') || null,

  setCredentials({ role, uid, email, name, token }) {
    this.currentRole = role;
    this.currentUid = uid;
    this.currentEmail = email;
    this.currentName = name;
    this.token = token;

    localStorage.setItem('scango_staff_role', role);
    localStorage.setItem('scango_staff_uid', uid);
    if (email) localStorage.setItem('scango_staff_email', email);
    if (name) localStorage.setItem('scango_staff_name', name);
    localStorage.setItem('scango_staff_token', this.token);
  },

  clearCredentials() {
    this.currentRole = null;
    this.currentUid = null;
    this.currentEmail = null;
    this.currentName = null;
    this.token = null;

    localStorage.removeItem('scango_staff_role');
    localStorage.removeItem('scango_staff_uid');
    localStorage.removeItem('scango_staff_email');
    localStorage.removeItem('scango_staff_name');
    localStorage.removeItem('scango_staff_token');
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem('scango_staff_role') && localStorage.getItem('scango_staff_token'));
  },

  getUser() {
    if (!this.isAuthenticated()) return null;
    return {
      role: localStorage.getItem('scango_staff_role') === 'STORE_MANAGER' ? 'ADMIN' : localStorage.getItem('scango_staff_role'),
      uid: localStorage.getItem('scango_staff_uid'),
      email: localStorage.getItem('scango_staff_email'),
      name: localStorage.getItem('scango_staff_name') || 'Staff User'
    };
  },

  getHeaders() {
    const bearer = localStorage.getItem('scango_staff_token');
    return { 'Content-Type': 'application/json', ...(bearer && { Authorization: `Bearer ${bearer}` }) };

  }
};

const defaultBase = import.meta.env.PROD ? 'https://scango-api-gateway.onrender.com/api/v1' : '/api/v1';
const base = (import.meta.env.VITE_API_BASE_URL?.trim() || defaultBase).replace(/\/$/, '');

// Wake the host with a public GET. Never replay a payment or other store mutation.
let healthRequest;
export function warmServer() {
  if (!healthRequest) {
    healthRequest = fetch(base + '/health', { cache: 'no-store', signal: AbortSignal.timeout(12000) })
      .then(async r => r.ok && (await r.json()).data?.status === 'healthy')
      .catch(() => false)
      .finally(() => { healthRequest = null; });
  }
  return healthRequest;
}

async function signIn(credentials, progress) {
  const deadline = Date.now() + 90000;
  let delay = 1000;
  let attempts = 0;
  while (Date.now() < deadline) {
    if (await warmServer()) {
      progress('Signing in…');
      try {
        return await rawApiRequest('/auth/login', 'POST', credentials, AbortSignal.timeout(20000));
      } catch (error) {
        // Invalid credentials, forbidden roles and rate limits are final.
        if (error.status && ![502, 503, 504].includes(error.status)) throw error;
        if (++attempts >= 2) break;
      }
    }
    progress('Connecting to the store server… Retrying automatically.');
    await new Promise(resolve => setTimeout(resolve, delay));
    delay = Math.min(delay * 2, 5000);
  }
  throw new Error('The store server is unavailable. Check your connection and select Sign in again.');
}

// Staff & Admin Auth Calls
export const AuthApi = {
  async login(email, password, role = null, progress = () => {}) {
    const res = await signIn({ email, password, role }, progress);
    if (res && res.data) {
      const { token, user } = res.data;
      StaffAuth.setCredentials({
        role: user.role,
        uid: user.uid,
        email: user.email,
        name: user.name,
        token: token
      });
      return res.data;
    }
    throw new Error('Authentication response invalid');
  },

  logout() {
    StaffAuth.clearCredentials();
    window.location.href = '/index.html';
  }
};

export let usageTier = 'normal';

// Every create/update/delete shows a success or failure popup. Reads stay silent.
const SILENT = [/^\/auth\//, /^\/receipts\/generate/, /^\/gate\/verify-receipt/, /\/qr\b/];
const SUBJECTS = [
  [/^\/cashier\/verify-payment/, 'Payment', 'confirmed'],
  [/^\/cashier\/flag-session/, 'Session hold', 'placed'],
  [/^\/cashier\/release-hold/, 'Session hold', 'released'],
  [/^\/gate\/clear-exit/, 'Exit', 'cleared'],
  [/^\/products/, 'Product'],
  [/^\/tax-rates/, 'Tax rate'],
  [/^\/manager\/alerts\/[^/]+\/resolve/, 'Security alert', 'resolved'],
  [/^\/manager\/staff/, 'Staff account'],
  [/^\/manager\/stations/, 'Station'],
];
function describe(endpoint, method, body) {
  const path = endpoint.split('?')[0];
  if (path === '/manager/stations/toggle') {
    const on = body?.enabled === true;
    return { subject: 'Station', done: on ? 'enabled' : 'disabled', text: `Station ${on ? 'enabled' : 'disabled'} successfully` };
  }
  if (/^\/manager\/stations\/[^/]+$/.test(path) && method === 'DELETE') {
    return { subject: 'Station', done: 'deleted', text: 'Station deleted successfully' };
  }
  if (path === '/manager/stations' && method === 'POST') {
    const name = body?.name ? ` "${body.name}"` : '';
    return { subject: 'Station', done: 'added', text: `Station${name} added successfully` };
  }
  for (const [pattern, subject, verb] of SUBJECTS) {
    if (!pattern.test(path)) continue;
    const done = verb || ({ POST: 'added', DELETE: 'removed' }[method] || 'updated');
    return { subject, done, text: `${subject} ${done} successfully` };
  }
  const done = { POST: 'added', DELETE: 'removed' }[method] || 'updated';
  return { subject: 'Request', done, text: `Item ${done} successfully` };
}

export async function apiRequest(endpoint, method = 'GET', body = null) {
  const verb = method.toUpperCase();
  if (verb === 'GET' || SILENT.some(pattern => pattern.test(endpoint))) return rawApiRequest(endpoint, method, body);
  const { subject, done, text } = describe(endpoint, verb, body);
  try {
    const result = await rawApiRequest(endpoint, method, body);
    toastSuccess(text);
    return result;
  } catch (error) {
    toastError(`${subject === 'Request' ? 'Action' : subject} could not be ${done}: ${error.message || 'Something went wrong.'}`);
    throw error;
  }
}

async function rawApiRequest(endpoint, method = 'GET', body = null, signal) {
  const response = await fetch(base + endpoint, {
    method, signal,
    headers: StaffAuth.getHeaders(),
    body: body == null ? undefined : JSON.stringify(body)
  });
  usageTier = response.headers.get('x-usage-tier') || 'normal';
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw Object.assign(new Error('The terminal could not reach the configured ScanGo API.'), { status: response.status });
  }
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/login') AuthApi.logout();
    const error = new Error(data?.error?.message || data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

// Cashier Service Calls
export const CashierApi = {
  async lookupSession(idOrOtp) {
    const clean = encodeURIComponent(idOrOtp.trim());
    try {
      // 1. Try dedicated cashier lookup first
      const res = await apiRequest(`/cashier/lookup/${clean}`);
      if (res && res.data && res.data.session) {
        return { data: res.data.session };
      }
      return res;
    } catch (err) {
      // 2. Fallback to direct sessions endpoint
      const res = await apiRequest(`/sessions/${clean}`);
      if (res && res.data && res.data.session) {
        return { data: res.data.session };
      }
      return res;
    }
  },

  async flagSession(sessionId, reason) {
    return apiRequest('/cashier/flag-session', 'POST', { session_id: sessionId, reason });
  },

  async releaseHold(sessionId) {
    return apiRequest('/cashier/release-hold', 'POST', { session_id: sessionId });
  },

  async getVerifiedPayments() {
    return apiRequest('/cashier/verified-payments');
  },

  async verifyPayment({ sessionId, cashReceived, cashierUid, counterId, paymentMethod }) {
    return apiRequest('/cashier/verify-payment', 'POST', {
      session_id: sessionId,
      cash_received: cashReceived,
      cashier_uid: cashierUid || StaffAuth.currentUid,
      counter_id: counterId || 'Counter #01',
      payment_method: paymentMethod
    });
  }
};

// Gate Guard Service Calls
export const GuardApi = {
  async getMetrics() {
    return apiRequest('/manager/metrics');
  },

  async getRecentSessions() {
    return apiRequest('/gate/sessions');
  },
  async getArrivals() {
    return apiRequest('/gate/arrivals');
  },
  async getExitLogs() {
    return apiRequest('/gate/exit-logs');
  },
  async getGateStats() {
    return apiRequest('/gate/stats');
  },

  async verifyReceipt(qrPayload) {
    return apiRequest('/gate/verify-receipt', 'POST', {
      raw_qr_payload: qrPayload,
      qr_payload: qrPayload
    });
  },

  async clearExit(sessionId, gateId = 'Exit Gate #01') {
    return apiRequest('/gate/clear-exit', 'POST', {
      session_id: sessionId,
      gate_id: gateId,
      officer_uid: StaffAuth.currentUid
    });
  }
};

// Admin (store manager) Service Calls
export const ManagerApi = {
  async getMetrics(storeId = 'STORE-ISB-01', period = 'daily', date = '') {
    return apiRequest(`/manager/metrics?store_id=${encodeURIComponent(storeId)}&period=${encodeURIComponent(period)}${date ? `&date=${encodeURIComponent(date)}` : ''}`);
  },
  resolveAlert(id) {
    return apiRequest(`/manager/alerts/${encodeURIComponent(id)}/resolve`, 'POST', {});
  },

  async getAuditLogs(limit = 50, action = null) {
    let url = `/manager/audit-logs?limit=${limit}`;
    if (action) url += `&action=${encodeURIComponent(action)}`;
    return apiRequest(url);
  },

  async getSecurityAlerts() {
    return apiRequest('/manager/security-alerts');
  },

  // Staff & Access Credentials Management (Admin Full Access)
  async sessionQr(sessionId) {
    return apiRequest('/receipts/generate', 'POST', { session_id: sessionId });
  },

  async getStaff() {
    return apiRequest('/manager/staff');
  },

  async createStaff({ name, email, password, role }) {
    return apiRequest('/manager/staff', 'POST', { name, email, password, role });
  },

  async updateStaffAccess(id, changes) {
    return apiRequest('/manager/staff/' + encodeURIComponent(id) + '/access', 'PATCH', changes);
  },

  async toggleStaffStatus(staffId) {
    return apiRequest(`/manager/staff/${staffId}/toggle`, 'PATCH');
  },

  async deleteStaff(staffId) {
    return apiRequest(`/manager/staff/${staffId}`, 'DELETE');
  },

  // Hardware Gate Screens & Turnstiles Control
  async createStation(station) {
    return apiRequest('/manager/stations', 'POST', station);
  },

  async getStations() {
    return apiRequest('/manager/stations');
  },

  async deleteStation(stationId) {
    return apiRequest('/manager/stations/' + encodeURIComponent(stationId), 'DELETE');
  },

  async toggleStation(stationId, enabled, isLocked) {
    return apiRequest('/manager/stations/toggle', 'POST', {
      station_id: stationId,
      enabled,
      is_locked: isLocked
    });
  }
};

// Product Catalog & Management Calls
export const ProductsApi = {
  async search(query = '', category = '', limit = 100, offset = 0) {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (category && category !== 'All') params.append('category', category);
    params.append('limit', String(limit));
    params.append('offset', String(offset));
    return apiRequest(`/products/search?${params.toString()}`);
  },

  async lookup(barcode) {
    return apiRequest(`/products/${barcode}`);
  },

  async getCategories() {
    return apiRequest('/products/categories');
  },

  async uploadImage(imageBase64) {
    return apiRequest('/products/upload-image', 'POST', { image_base64: imageBase64 });
  },

  async create(productData) {
    return apiRequest('/products', 'POST', productData);
  },

  async update(barcode, updateData) {
    return apiRequest(`/products/${barcode}`, 'PUT', updateData);
  },

  async delete(barcode) {
    return apiRequest(`/products/${barcode}`, 'DELETE');
  }
};
