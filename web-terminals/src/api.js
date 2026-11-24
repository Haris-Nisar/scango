// Scan&Go Unified Web API Client for Staff Terminals
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api/v1'
  : '/api/v1';

export const StaffRoles = {
  CASHIER: 'CASHIER',
  GATE_GUARD: 'GATE_GUARD',
  STORE_MANAGER: 'STORE_MANAGER',
  ADMIN: 'ADMIN'
};

// Default development staff tokens matching seedStaff.js
export const StaffAuth = {
  currentRole: localStorage.getItem('scango_staff_role') || StaffRoles.CASHIER,
  currentUid: localStorage.getItem('scango_staff_uid') || 'staff_cashier_01',

  setCredentials(role, uid) {
    this.currentRole = role;
    this.currentUid = uid;
    localStorage.setItem('scango_staff_role', role);
    localStorage.setItem('scango_staff_uid', uid);
  },

  getHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.currentUid}`,
      'x-mock-role': this.currentRole,
      'x-mock-uid': this.currentUid
    };
  }
};

export async function apiRequest(endpoint, method = 'GET', body = null) {
  const url = `${API_BASE}${endpoint}`;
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
}

// Cashier Service Calls
export const CashierApi = {
  async lookupSession(idOrOtp) {
    return apiRequest(`/sessions/${encodeURIComponent(idOrOtp)}`);
  },

  async verifyPayment({ sessionId, cashReceived, cashierUid, counterId, cashOtp }) {
    return apiRequest('/cashier/verify-payment', 'POST', {
      session_id: sessionId,
      cash_received: cashReceived,
      cashier_uid: cashierUid || StaffAuth.currentUid,
      counter_id: counterId || 'Counter #01',
      cash_otp: cashOtp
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
    return apiRequest(`/manager/security-alerts/${alertId}/resolve`, 'POST', {
      notes: resolutionNotes
    });
  }
};

// Product Catalog & Management Calls
export const ProductsApi = {
  async search(query = '', category = '', limit = 100, offset = 0) {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (category && category !== 'All') params.append('category', category);
    params.append('limit', limit);
    params.append('offset', offset);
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
