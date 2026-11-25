// Happy Mart Unified Web API Client for Staff Terminals
export const StaffRoles = {
  CASHIER: 'CASHIER',
  GATE_GUARD: 'GATE_GUARD',
  STORE_MANAGER: 'STORE_MANAGER',
  ADMIN: 'ADMIN'
};

// Default development staff tokens matching seedStaff.js
export const StaffAuth = {
  currentRole: localStorage.getItem('scango_staff_role') || StaffRoles.STORE_MANAGER,
  currentUid: localStorage.getItem('scango_staff_uid') || 'staff_manager_01',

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
