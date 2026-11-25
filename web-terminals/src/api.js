// Happy Mart Unified Web API Client for Staff Terminals
export const StaffRoles = {
  CASHIER: 'CASHIER',
  GATE_GUARD: 'GATE_GUARD',
  STORE_MANAGER: 'STORE_MANAGER',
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
    this.token = token || `staff_${role.toLowerCase()}_${uid}`;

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
    return Boolean(localStorage.getItem('scango_staff_role') && (localStorage.getItem('scango_staff_token') || localStorage.getItem('scango_staff_uid')));
  },

  getUser() {
    if (!this.isAuthenticated()) return null;
    return {
      role: localStorage.getItem('scango_staff_role'),
      uid: localStorage.getItem('scango_staff_uid'),
      email: localStorage.getItem('scango_staff_email'),
      name: localStorage.getItem('scango_staff_name') || 'Staff User'
    };
  },

  getHeaders() {
    const bearer = this.token || localStorage.getItem('scango_staff_token') || this.currentUid || 'staff_admin_01';
    const role = this.currentRole || localStorage.getItem('scango_staff_role') || 'ADMIN';
    const uid = this.currentUid || localStorage.getItem('scango_staff_uid') || 'staff_admin_01';

    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${bearer}`,
      'x-mock-role': role,
      'x-mock-uid': uid
    };
  }
};

// Staff & Admin Auth Calls
export const AuthApi = {
  async login(email, password, role = null) {
    const res = await apiRequest('/auth/login', 'POST', { email, password, role });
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

export async function apiRequest(endpoint, method = 'GET', body = null) {
  // Try via proxy first (/api/v1), fallback to direct (http://localhost:5000/api/v1) if proxy fails
  const targets = [
    `/api/v1${endpoint}`,
    `http://localhost:5000/api/v1${endpoint}`,
    `http://127.0.0.1:5000/api/v1${endpoint}`
  ];

  let lastError = null;

  for (const url of targets) {
    try {
      const options = {
        method,
        headers: StaffAuth.getHeaders()
      };

      if (body) {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(url, options);
      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data?.error?.message || data?.message || `Request failed (${response.status})`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return data;
    } catch (err) {
      lastError = err;
      // If it's an HTTP response error with a status code from the server, do not try next targets
      if (err.status) {
        throw err;
      }
      // If it was a network failure ("Failed to fetch"), try next target
    }
  }

  throw lastError || new Error('Network error: Unable to reach backend server. Please verify backend is running on port 5000.');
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

  async verifyPayment({ sessionId, cashReceived, cashierUid, counterId, cashOtp }) {
    return apiRequest('/cashier/verify-payment', 'POST', {
      session_id: sessionId,
      cash_received: cashReceived,
      cashier_uid: cashierUid || StaffAuth.currentUid,
      counter_id: counterId || 'Counter #01',
      cash_otp: cashOtp,
      otp_code: cashOtp
    });
  }
};

// Gate Guard Service Calls
export const GuardApi = {
  async getMetrics() {
    return apiRequest('/manager/metrics');
  },

  async getRecentSessions() {
    return apiRequest('/manager/audit-logs?limit=25');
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

// Store Manager Service Calls
export const ManagerApi = {
  async getMetrics(storeId = 'STORE-ISB-01') {
    return apiRequest(`/manager/metrics?store_id=${encodeURIComponent(storeId)}`);
  },

  async getAuditLogs(limit = 50, action = null) {
    let url = `/manager/audit-logs?limit=${limit}`;
    if (action) url += `&action=${encodeURIComponent(action)}`;
    return apiRequest(url);
  },

  async getSecurityAlerts() {
    return apiRequest('/manager/security-alerts');
  },

  async resolveAlert(alertId, resolutionNotes) {
    return apiRequest(`/manager/security-alerts/${alertId}/resolve`, 'PATCH', {
      resolution_notes: resolutionNotes
    });
  },

  // Staff & Access Credentials Management (Admin Full Access)
  async getStaff() {
    return apiRequest('/manager/staff');
  },

  async createStaff({ name, email, password, role }) {
    return apiRequest('/manager/staff', 'POST', { name, email, password, role });
  },

  async toggleStaffStatus(staffId) {
    return apiRequest(`/manager/staff/${staffId}/toggle`, 'PATCH');
  },

  async deleteStaff(staffId) {
    return apiRequest(`/manager/staff/${staffId}`, 'DELETE');
  },

  // Hardware Gate Screens & Turnstiles Control
  async getStations() {
    return apiRequest('/manager/stations');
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
