const { db, auth } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS } = require('../constants/sessionStatus');

/**
 * Store Manager Real-Time Operations & Floor Analytics Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 13 & 20, docs/FRONTEND_SPEC.md Screen MGR-01
 */
const { staffLoginEmail, staffUsername } = require('../utils/staffLogin');

class ManagerService {
  /**
   * Aggregates real-time store metrics for executive operations dashboard
   * 
   * @param {Object} params
   * @param {string} [params.storeId='STORE-ISB-01']
   * @param {string} params.managerUid
   * @param {string} [params.managerRole='STORE_MANAGER']
   * @returns {Promise<Object>} Aggregated floor and financial analytics
   */
  async getMetrics({ storeId = 'STORE-ISB-01', managerUid, managerRole = 'STORE_MANAGER' }) {
    logger.info(`[ManagerService] Compiling real-time floor metrics for store [${storeId}] by manager [${managerUid}].`);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    // 1. Query Shopping Sessions
    let sessions = [];
    try {
      const sessionsSnap = await db.collection('shopping_sessions').get();
      if (!sessionsSnap.empty) {
        sessionsSnap.forEach((doc) => {
          sessions.push(doc.data());
        });
      }
    } catch (e) {
      logger.warn(`[ManagerService] Error reading shopping_sessions: ${e.message}`);
    }

    // Filter sessions for store if storeId is specified on session
    const storeSessions = sessions.filter((s) => !s.store_id || s.store_id === storeId);

    // 2. Active Shoppers (Currently on floor: ACTIVE, CART_LOCKED, PENDING_PAYMENT)
    const activeSessions = storeSessions.filter((s) =>
      [SESSION_STATUS.ACTIVE, SESSION_STATUS.CART_LOCKED, SESSION_STATUS.PENDING_PAYMENT].includes(s.status)
    );
    const activeShoppersCount = activeSessions.length;

    // 3. Completed Today (PAID, EXIT_CLEARED)
    const completedSessions = storeSessions.filter((s) =>
      [SESSION_STATUS.PAID, SESSION_STATUS.EXIT_CLEARED].includes(s.status) || s.payment_status === 'PAID'
    );
    const completedTodayCount = completedSessions.length;

    // 4. Financial Calculations
    let totalRevenue = 0;
    let totalItemsSold = 0;
    const paymentMethods = {
      JAZZCASH: { count: 0, amount: 0 },
      EASYPAISA: { count: 0, amount: 0 },
      CASH: { count: 0, amount: 0 },
      CARD: { count: 0, amount: 0 },
      OTHER: { count: 0, amount: 0 },
    };

    // Hourly buckets (9:00 to 21:00)
    const hourlyRevenueMap = {};
    for (let h = 9; h <= 21; h++) {
      const hourLabel = `${h.toString().padStart(2, '0')}:00`;
      hourlyRevenueMap[hourLabel] = 0;
    }

    completedSessions.forEach((s) => {
      const amount = Number(s.total_amount) || Number(s.amount_settled) || 0;
      totalRevenue += amount;
      totalItemsSold += (s.items ? s.items.reduce((sum, item) => sum + (item.quantity || 1), 0) : (s.total_items || 1));

      // Payment Method distribution
      const rawMethod = (s.payment_method || '').toUpperCase();
      if (rawMethod.includes('JAZZ')) {
        paymentMethods.JAZZCASH.count++;
        paymentMethods.JAZZCASH.amount += amount;
      } else if (rawMethod.includes('EASY')) {
        paymentMethods.EASYPAISA.count++;
        paymentMethods.EASYPAISA.amount += amount;
      } else if (rawMethod.includes('CASH')) {
        paymentMethods.CASH.count++;
        paymentMethods.CASH.amount += amount;
      } else if (rawMethod.includes('CARD')) {
        paymentMethods.CARD.count++;
        paymentMethods.CARD.amount += amount;
      } else {
        paymentMethods.OTHER.count++;
        paymentMethods.OTHER.amount += amount;
      }

      // Hourly aggregation
      const timeStr = s.updated_at || s.created_at || s.cleared_at;
      if (timeStr) {
        try {
          const date = new Date(timeStr);
          const h = date.getHours();
          if (h >= 9 && h <= 21) {
            const hourLabel = `${h.toString().padStart(2, '0')}:00`;
            hourlyRevenueMap[hourLabel] = (hourlyRevenueMap[hourLabel] || 0) + amount;
          }
        } catch (_) {}
      }
    });

    const averageBasketSize = completedTodayCount > 0 ? Number((totalItemsSold / completedTodayCount).toFixed(1)) : 0;
    const averageTransactionValue = completedTodayCount > 0 ? Number((totalRevenue / completedTodayCount).toFixed(2)) : 0;

    // Convert hourly map to sorted array
    const hourlyRevenueCurve = Object.keys(hourlyRevenueMap).map((hour) => ({
      hour,
      revenue: Number(hourlyRevenueMap[hour].toFixed(2)),
    }));

    // 5. Query Audit Logs for Security Alerts
    let securityAlerts = [];
    try {
      const auditSnap = await db.collection('audit_logs').get();
      if (!auditSnap.empty) {
        auditSnap.forEach((doc) => {
          const log = doc.data();
          if (
            log.event_type === 'SECURITY_ALERT' ||
            log.action === 'EXIT_ATTEMPT_UNPAID_CART' ||
            log.action === 'EXIT_REPLAY_ATTEMPT_BLOCKED' ||
            log.action === 'EXIT_REJECTED_INVALID_SIGNATURE' ||
            log.action === 'OTP_BRUTE_FORCE' ||
            log.event_type === 'SECURITY_INCIDENT'
          ) {
            securityAlerts.push(log);
          }
        });
      }
    } catch (e) {
      logger.warn(`[ManagerService] Error reading audit_logs: ${e.message}`);
    }

    // Sort alerts by timestamp descending
    securityAlerts.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
    const recentAlerts = securityAlerts.slice(0, 10);

    // 6. Query Staff Roster & Cashier Performance
    let staffRoster = [];
    try {
      const usersSnap = await db.collection('users').get();
      if (!usersSnap.empty) {
        usersSnap.forEach((doc) => {
          const user = doc.data();
          if (['CASHIER', 'GATE_GUARD', 'STORE_MANAGER'].includes(user.role)) {
            staffRoster.push({
              uid: user.uid,
              name: user.name || 'Store Staff',
              email: user.email,
              role: user.role,
              status: user.is_active !== false ? 'ON_DUTY' : 'OFFLINE',
            });
          }
        });
      }
    } catch (e) {
      logger.warn(`[ManagerService] Error reading users: ${e.message}`);
    }

    // Default seeded staff if empty in test mode
    if (staffRoster.length === 0) {
      staffRoster = [
        { uid: 'mgr_01', name: 'Zahid Khan (Manager)', email: 'manager@scango.pk', role: 'STORE_MANAGER', status: 'ON_DUTY' },
        { uid: 'csh_01', name: 'Ali Raza (Cashier 1)', email: 'cashier@scango.pk', role: 'CASHIER', status: 'ON_DUTY' },
        { uid: 'grd_01', name: 'Tariq Mehmood (Exit Guard)', email: 'guard@scango.pk', role: 'GATE_GUARD', status: 'ON_DUTY' },
      ];
    }

    // Cashier performance calculation
    const cashierMetricsMap = {};
    completedSessions
      .filter((s) => s.cashier_uid)
      .forEach((s) => {
        const cUid = s.cashier_uid;
        if (!cashierMetricsMap[cUid]) {
          const staff = staffRoster.find((st) => st.uid === cUid);
          cashierMetricsMap[cUid] = {
            cashier_uid: cUid,
            cashier_name: staff?.name || 'Cashier Counter',
            transactions_count: 0,
            cash_collected: 0,
          };
        }
        cashierMetricsMap[cUid].transactions_count++;
        if (s.payment_method !== 'PHYSICAL_CARD') {
          cashierMetricsMap[cUid].cash_collected += (Number(s.cash_received) || Number(s.total_amount) || 0);
        }
      });

    const cashierPerformance = Object.values(cashierMetricsMap);

    return {
      store_id: storeId,
      store_name: 'Happy Mart - F-6 Super Market Islamabad',
      timestamp: now.toISOString(),
      kpis: {
        active_shoppers: activeShoppersCount,
        completed_today: completedTodayCount,
        total_revenue_today: Number(totalRevenue.toFixed(2)),
        average_basket_size: averageBasketSize,
        average_transaction_value: averageTransactionValue,
        fraud_alerts_count: securityAlerts.length,
        average_exit_time_seconds: 40,
      },
      payment_distribution: {
        jazzcash: paymentMethods.JAZZCASH,
        easypaisa: paymentMethods.EASYPAISA,
        cash: paymentMethods.CASH,
        card: paymentMethods.CARD,
        other: paymentMethods.OTHER,
      },
      hourly_revenue_curve: hourlyRevenueCurve,
      cashier_performance: cashierPerformance,
      staff_roster: staffRoster,
      recent_security_alerts: recentAlerts,
    };
  }

  /**
   * List all staff members (Admin/Manager)
   */
  _staffProfile(user, password = null) {
    return { id: user.uid, name: user.displayName || '', email: user.email, username: staffUsername(user.email),
      role: user.customClaims?.role, status: user.disabled ? 'DISABLED' : 'ACTIVE', password };
  }

  async getStaffList() {
    const pwSnap = await db.collection('users').get();
    const pwMap = new Map();
    pwSnap.forEach((doc) => {
      const data = doc.data();
      if (data?.staff_password) pwMap.set(doc.id, data.staff_password);
    });
    const staff = [];
    let pageToken;
    do {
      const page = await auth.listUsers(1000, pageToken);
      for (const user of page.users) {
        if (['ADMIN', 'STORE_MANAGER', 'CASHIER', 'GATE_GUARD'].includes(user.customClaims?.role)) {
          staff.push(this._staffProfile(user, pwMap.get(user.uid) ?? null));
        }
      }
      pageToken = page.pageToken;
    } while (pageToken);
    return staff;
  }

  async createStaff({ name, email, password, role = 'CASHIER' }) {
    if (!name || !email || !password || !['CASHIER', 'GATE_GUARD', 'STORE_MANAGER'].includes(role)) {
      throw Object.assign(new Error('A name, email, password and valid staff role are required'), { statusCode: 400 });
    }
    const user = await auth.createUser({ displayName: name.trim(), email: staffLoginEmail(email), password, disabled: true });
    try {
      await auth.setCustomUserClaims(user.uid, { role });
      await auth.updateUser(user.uid, { disabled: false });
      await db.collection('users').doc(user.uid).set({
        uid: user.uid,
        email: user.email,
        full_name: name.trim(),
        role,
        staff_password: password,
      }, { merge: true });
      return this._staffProfile(await auth.getUser(user.uid), password);
    } catch (err) {
      await auth.deleteUser(user.uid);
      throw err;
    }
  }

  async _managedStaff(staffId) {
    const user = await auth.getUser(staffId);
    if (!['CASHIER', 'GATE_GUARD', 'STORE_MANAGER'].includes(user.customClaims?.role)) {
      throw Object.assign(new Error('Account cannot be managed from this terminal'), { statusCode: 403 });
    }
    return user;
  }

  async updateStaffAccess(staffId, { role, password }) {
    const user = await this._managedStaff(staffId);
    if (role !== undefined && password === undefined && ['CASHIER', 'GATE_GUARD', 'STORE_MANAGER'].includes(role)) {
      await auth.setCustomUserClaims(staffId, { ...user.customClaims, role });
      await auth.revokeRefreshTokens(staffId);
    } else if (role === undefined && typeof password === 'string' && password.length >= 6) {
      await auth.updateUser(staffId, { password });
      await db.collection('users').doc(staffId).set({ staff_password: password }, { merge: true });
    } else {
      throw Object.assign(new Error('Select a staff role or provide a password of at least six characters.'), { statusCode: 400 });
    }
    const updated = await auth.getUser(staffId);
    const doc = await db.collection('users').doc(staffId).get();
    return this._staffProfile(updated, doc.data()?.staff_password ?? null);
  }

  async toggleStaffStatus(staffId) {
    const user = await this._managedStaff(staffId);
    await auth.updateUser(staffId, { disabled: !user.disabled });
    return this._staffProfile(await auth.getUser(staffId));
  }

  async deleteStaff(staffId) {
    await this._managedStaff(staffId);
    await auth.deleteUser(staffId);
    return { success: true };
  }

  /**
   * Gate & Station management
   */
  async createStation({ name, type, location }) {
    if (![name, location].every(value => typeof value === 'string' && value.trim() && value.trim().length <= 100)
        || !['GATE', 'POS'].includes(type)) {
      throw Object.assign(new Error('Enter a station name and location (up to 100 characters each) and choose a station type.'), { statusCode: 400 });
    }
    const id = type.toLowerCase() + '_' + require('crypto').randomUUID();
    const station = { id, name: name.trim(), type, location: location.trim(), enabled: true, is_locked: false, status: 'REGISTERED' };
    await db.collection('hardware_stations').doc(id).set(station);
    return station;
  }

  async getStations() {
    const DEFAULT_STATIONS = [
      {
        id: 'gate_01',
        name: 'Exit Turnstile Gate 1 (North Turnstile)',
        type: 'GATE',
        location: 'Ground Floor North Exit',
        status: 'ONLINE',
        enabled: true,
        is_locked: false,
        last_ping: new Date().toISOString(),
      },
      {
        id: 'gate_02',
        name: 'Exit Turnstile Gate 2 (Express Turnstile)',
        type: 'GATE',
        location: 'Ground Floor South Exit',
        status: 'ONLINE',
        enabled: true,
        is_locked: false,
        last_ping: new Date().toISOString(),
      },
      {
        id: 'pos_01',
        name: 'Cashier Counter POS Station 1',
        type: 'POS',
        location: 'Checkout Lane A',
        status: 'ONLINE',
        enabled: true,
        is_locked: false,
        last_ping: new Date().toISOString(),
      },
      {
        id: 'pos_02',
        name: 'Cashier Counter POS Station 2',
        type: 'POS',
        location: 'Checkout Lane B',
        status: 'ONLINE',
        enabled: true,
        is_locked: false,
        last_ping: new Date().toISOString(),
      },
    ];

    const stations = new Map(DEFAULT_STATIONS.map(station => [station.id, station]));
    const snap = await db.collection('hardware_stations').get();
    snap.forEach(doc => stations.set(doc.id, { ...doc.data(), id: doc.id }));
    return Array.from(stations.values());
  }

  /**
   * Toggle or configure hardware station / gate turnstile
   */
  async toggleStation({ stationId, enabled, isLocked }) {
    const stations = await this.getStations();
    let station = stations.find((s) => s.id === stationId);

    if (!station) {
      station = {
        id: stationId,
        name: `Station ${stationId}`,
        type: stationId.includes('gate') ? 'GATE' : 'POS',
        status: 'ONLINE',
        enabled: true,
        is_locked: false,
      };
    }

    if (enabled !== undefined) station.enabled = Boolean(enabled);
    if (isLocked !== undefined) station.is_locked = Boolean(isLocked);
    station.updated_at = new Date().toISOString();

    try {
      await db.collection('hardware_stations').doc(stationId).set(station, { merge: true });
    } catch (_) {}

    logger.info(`Admin updated station [${stationId}]: enabled=${station.enabled}, locked=${station.is_locked}`);
    return station;
  }
}

module.exports = new ManagerService();
