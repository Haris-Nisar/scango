const cache = require('../utils/readCache');
const { db, auth } = require('../config/firebase');
const dashboardSnapshot = require('../utils/dashboardSnapshot');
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
  getMetrics(options = {}) {
    const key = JSON.stringify([options.storeId, options.managerRole, new Date().toDateString()]);
    return cache.read('analytics', () => this.computeMetrics(options), key);
  }

  async computeMetrics({ storeId = 'STORE-ISB-01', managerUid, managerRole = 'STORE_MANAGER' }) {
    logger.info(`[ManagerService] Compiling real-time floor metrics for store [${storeId}] by manager [${managerUid}].`);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    // 1. Query Shopping Sessions
    let sessions = [];
    try {
      const sessionsSnap = await dashboardSnapshot('overview', db.collection('shopping_sessions'), 330000);
      if (!sessionsSnap.empty) {
        sessionsSnap.forEach((doc) => {
          sessions.push(doc.data());
        });
      }
    } catch (e) {
      logger.warn(`[ManagerService] Error reading shopping_sessions: ${e.message}`);
      throw e;
    }

    // Filter sessions for store (treat default 'STORE-ISB-01' / 'store_isb_f7' / 'ALL' as the primary store)
    const isDefaultStore = !storeId || storeId === 'ALL' || storeId === 'STORE-ISB-01' || storeId === 'store_isb_f7';
    const storeSessions = isDefaultStore
      ? sessions
      : sessions.filter((s) => !s.store_id || s.store_id === storeId);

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

      // Hourly aggregation in store-local time (default +300 min = PKT)
      const timeStr = s.paid_at || s.cleared_at || s.updated_at || s.created_at;
      if (timeStr) {
        try {
          const offsetMin = Number.isFinite(Number(process.env.STORE_UTC_OFFSET_MINUTES))
            ? Number(process.env.STORE_UTC_OFFSET_MINUTES)
            : 300;
          const localDate = new Date(new Date(timeStr).getTime() + offsetMin * 60 * 1000);
          const h = localDate.getUTCHours();
          if (Number.isFinite(h)) {
            const hourLabel = `${h.toString().padStart(2, '0')}:00`;
            hourlyRevenueMap[hourLabel] = (hourlyRevenueMap[hourLabel] || 0) + amount;
          }
        } catch (_) {}
      }
    });

    const averageBasketSize = completedTodayCount > 0 ? Number((totalItemsSold / completedTodayCount).toFixed(1)) : 0;
    const averageTransactionValue = completedTodayCount > 0 ? Number((totalRevenue / completedTodayCount).toFixed(2)) : 0;

    // Convert hourly map to sorted array
    const hourlyRevenueCurve = Object.keys(hourlyRevenueMap)
      .sort()
      .map((hour) => ({
        hour,
        revenue: Number(hourlyRevenueMap[hour].toFixed(2)),
      }));

    // 5. Query Audit Logs for Security Alerts
    let securityAlerts = [];
    try {
      const auditSnap = await dashboardSnapshot('alerts', db.collection('audit_logs'), 330000);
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
      throw e;
    }

    // Sort alerts by timestamp descending
    securityAlerts.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
    const recentAlerts = securityAlerts.slice(0, 10);

    // 6. Query Staff Roster & Cashier Performance
    let staffRoster = [];
    try {
      const usersSnap = await dashboardSnapshot('roster', db.collection('users')
        .where('role', 'in', ['CASHIER', 'GATE_GUARD', 'STORE_MANAGER']));
      if (!usersSnap.empty) {
        usersSnap.forEach((doc) => {
          const user = doc.data();
          if (['CASHIER', 'GATE_GUARD', 'STORE_MANAGER'].includes(user.role)) {
            staffRoster.push({
              uid: user.uid || doc.id,
              name: user.full_name || user.name || user.email || 'Store Staff',
              email: user.email,
              role: user.role,
              counter_number: user.counter_number || user.assigned_counter || 'Counter 01',
              status: user.is_active !== false ? 'ON_DUTY' : 'OFFLINE',
            });
          }
        });
      }
    } catch (e) {
      logger.warn(`[ManagerService] Error reading users: ${e.message}`);
      throw e;
    }

    // Cashier performance calculation
    const cashierMetricsMap = {};
    completedSessions
      .filter((s) => s.cashier_uid)
      .forEach((s) => {
        const cUid = s.cashier_uid;
        if (!cashierMetricsMap[cUid]) {
          const staff = staffRoster.find((st) => st.uid === cUid);
          const displayName = s.cashier_name || staff?.name || staff?.email || cUid;
          cashierMetricsMap[cUid] = {
            cashier_uid: cUid,
            name: displayName,
            cashier_name: displayName,
            counter_number: s.counter_number || staff?.counter_number || 'Counter 01',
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

    // Recent sessions with cashier, counter, and full cart details
    const recentSessions = [...storeSessions]
      .sort((a, b) => new Date(b.updated_at || b.start_time || b.created_at || 0) - new Date(a.updated_at || a.start_time || a.created_at || 0))
      .slice(0, 50)
      .map((s) => {
        const staff = s.cashier_uid ? staffRoster.find((st) => st.uid === s.cashier_uid) : null;
        const cashierName = s.cashier_uid
          ? (s.cashier_name || staff?.name || staff?.email || s.cashier_uid)
          : (s.payment_method && s.payment_method !== 'CASH' && s.payment_method !== 'PHYSICAL_CARD' ? 'Self-Checkout' : '—');
        const counterNumber = s.cashier_uid
          ? (s.counter_number || staff?.counter_number || 'Counter 01')
          : (s.payment_method && s.payment_method !== 'CASH' && s.payment_method !== 'PHYSICAL_CARD' ? 'Digital' : '—');
        return {
          session_id: s.session_id,
          status: s.status,
          customer_name: s.customer_name || 'Customer',
          customer_uid: s.customer_uid || null,
          cashier_uid: s.cashier_uid || null,
          cashier_name: cashierName,
          counter_number: counterNumber,
          payment_method: s.payment_method || '—',
          subtotal: Number(s.subtotal || 0),
          tax_amount: Number(s.tax_amount ?? s.tax ?? 0),
          total_amount: Number(s.total_amount || 0),
          cash_received: s.cash_received != null ? Number(s.cash_received) : null,
          change_returned: s.change_returned != null ? Number(s.change_returned) : null,
          start_time: s.start_time || s.created_at || null,
          paid_at: s.paid_at || null,
          cleared_at: s.cleared_at || null,
          items: (s.items || []).map((it) => ({
            barcode: it.barcode || '',
            name: it.name || 'Item',
            quantity: Number(it.quantity || 1),
            unit_price: Number(it.unit_price ?? it.price ?? 0),
            line_total: Number(it.line_total ?? it.total_price ?? 0),
            tax_rate: Number(it.tax_rate || 0),
          })),
        };
      });

    const exitDurations = sessions
      .filter((s) => s.status === 'EXIT_CLEARED' && s.paid_at && s.cleared_at)
      .map((s) => (new Date(s.cleared_at).getTime() - new Date(s.paid_at).getTime()) / 1000)
      .filter((sec) => Number.isFinite(sec) && sec >= 0);
    const averageExitTimeSeconds = exitDurations.length
      ? Math.round(exitDurations.reduce((sum, sec) => sum + sec, 0) / exitDurations.length)
      : 0;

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
        average_exit_time_seconds: averageExitTimeSeconds,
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
      recent_sessions: recentSessions,
    };
  }

  /**
   * List all staff members (Admin/Manager)
   */
  _staffProfile(user) {
    return {
      id: user.uid,
      name: user.displayName || '',
      email: user.email,
      username: staffUsername(user.email),
      role: user.customClaims?.role,
      status: user.disabled ? 'DISABLED' : 'ACTIVE',
    };
  }

  getStaffList() {
    return cache.read('staff', () => this.fetchStaffList());
  }

  async fetchStaffList() {
    const staff = [];
    let pageToken;
    do {
      const page = await auth.listUsers(1000, pageToken);
      for (const user of page.users) {
        if (['ADMIN', 'STORE_MANAGER', 'CASHIER', 'GATE_GUARD'].includes(user.customClaims?.role)) {
          staff.push(this._staffProfile(user));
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
      }, { merge: true });
      cache.invalidate('staff', 'analytics');
      return this._staffProfile(await auth.getUser(user.uid));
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
    } else {
      throw Object.assign(new Error('Select a staff role or provide a password of at least six characters.'), { statusCode: 400 });
    }
    cache.invalidate('staff', 'analytics');
    const updated = await auth.getUser(staffId);
    return this._staffProfile(updated);
  }

  async toggleStaffStatus(staffId) {
    const user = await this._managedStaff(staffId);
    await auth.updateUser(staffId, { disabled: !user.disabled });
    cache.invalidate('staff', 'analytics');
    return this._staffProfile(await auth.getUser(staffId));
  }

  async deleteStaff(staffId) {
    await this._managedStaff(staffId);
    await auth.deleteUser(staffId);
    cache.invalidate('staff', 'analytics');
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
    cache.invalidate('stations');
    return station;
  }

  getStations() {
    return cache.read('stations', () => this.fetchStations());
  }

  async fetchStations() {
    const snap = await db.collection('hardware_stations').get();
    return snap.docs.map(doc => ({ ...doc.data(), id: doc.id }));
  }

  async toggleStation({ stationId, enabled, isLocked }) {
    const ref = db.collection('hardware_stations').doc(stationId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw Object.assign(new Error('Station not found.'), { statusCode: 404 });
    }
    const station = { ...doc.data(), id: doc.id };
    if (enabled !== undefined) station.enabled = Boolean(enabled);
    if (isLocked !== undefined) station.is_locked = Boolean(isLocked);
    station.updated_at = new Date().toISOString();

    await ref.update({
      ...(enabled !== undefined ? { enabled: station.enabled } : {}),
      ...(isLocked !== undefined ? { is_locked: station.is_locked } : {}),
      updated_at: station.updated_at,
    });

    logger.info(`Admin updated station [${stationId}]: enabled=${station.enabled}, locked=${station.is_locked}`);
    cache.invalidate('stations');
    return station;
  }

  async deleteStation({ stationId, actorUid = null, actorRole = 'ADMIN' }) {
    const ref = db.collection('hardware_stations').doc(String(stationId));
    const doc = await ref.get();
    if (!doc.exists) {
      throw Object.assign(new Error('Station not found.'), { statusCode: 404 });
    }
    const station = { ...doc.data(), id: doc.id };
    await ref.delete();
    const nowIso = new Date().toISOString();
    await db.collection('audit_logs').add({
      action: 'STATION_DELETED', event_type: 'STATION_DELETED', performed_by: actorUid, user_role: actorRole,
      details: { station_id: station.id, name: station.name, type: station.type }, timestamp: nowIso,
    });
    logger.info(`Station [${stationId}] deleted by [${actorUid}]`);
    cache.invalidate('stations');
    return { id: station.id, name: station.name, deleted: true };
  }
}

module.exports = new ManagerService();
