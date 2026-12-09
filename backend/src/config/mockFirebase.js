/**
 * High-Fidelity In-Memory Mock for Cloud Firestore and Firebase Auth
 * Used during automated testing and offline local development when
 * live Google Cloud Service Account credentials are not present.
 */

class MockFirestore {
  constructor() {
    this.store = new Map(); // collectionName -> Map(docId -> data)
  }

  _getCol(name) {
    if (!this.store.has(name)) {
      this.store.set(name, new Map());
    }
    return this.store.get(name);
  }

  collection(colName) {
    const col = this._getCol(colName);

    const buildQuery = (filters = [], ordering = null) => ({
      where: (field, op, val) => buildQuery([...filters, { field, op, val }], ordering),
      limit: (count) => ({
        get: async () => {
          const res = await buildQuery(filters, ordering).get();
          return {
            ...res,
            docs: res.docs.slice(0, count),
            size: Math.min(res.size, count),
          };
        },
      }),
      orderBy: (field, direction = 'asc') => buildQuery(filters, { field, direction }),
      get: async () => {
        const matches = [];
        for (const [id, item] of col.entries()) {
          let match = true;
          for (const f of filters) {
            if (f.op === '==' && item[f.field] !== f.val) match = false;
            else if (f.op === '!=' && item[f.field] === f.val) match = false;
            else if (f.op === 'in' && (!Array.isArray(f.val) || !f.val.includes(item[f.field]))) match = false;
            else if (f.op === '>' && item[f.field] <= f.val) match = false;
            else if (f.op === '>=' && item[f.field] < f.val) match = false;
            else if (f.op === '<' && item[f.field] >= f.val) match = false;
            else if (f.op === '<=' && item[f.field] > f.val) match = false;
            else if (f.op === 'array-contains' && (!Array.isArray(item[f.field]) || !item[f.field].includes(f.val))) match = false;
          }
          if (match) {
            matches.push({
              id,
              exists: true,
              data: () => JSON.parse(JSON.stringify(item)),
            });
          }
        }
        if (ordering) {
          const { field, direction } = ordering;
          matches.sort((left, right) => {
            const a = left.data()[field];
            const b = right.data()[field];
            return (a < b ? -1 : a > b ? 1 : 0) * (direction === 'desc' ? -1 : 1);
          });
        }
        return {
          docs: matches,
          size: matches.length,
          empty: matches.length === 0,
          forEach: (cb) => matches.forEach(cb),
        };
      },
    });

    return {
      doc: (docId) => {
        const id = docId || `mock_doc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        return {
          id,
          get: async () => {
            const exists = col.has(id);
            const data = exists ? JSON.parse(JSON.stringify(col.get(id))) : undefined;
            return {
              id,
              exists,
              data: () => data,
            };
          },
          set: async (data, options = {}) => {
            if (options.merge && col.has(id)) {
              col.set(id, { ...col.get(id), ...data });
            } else {
              col.set(id, { ...data });
            }
          },
          update: async (data) => {
            if (!col.has(id)) {
              const err = new Error(`NOT_FOUND: No document to update at ${colName}/${id}`);
              err.code = 5; // gRPC NOT_FOUND
              throw err;
            }
            const current = JSON.parse(JSON.stringify(col.get(id)));
            for (const [key, value] of Object.entries(data)) {
              if (key.includes('.')) {
                const parts = key.split('.');
                let curr = current;
                for (let i = 0; i < parts.length - 1; i++) {
                  if (!curr[parts[i]] || typeof curr[parts[i]] !== 'object') {
                    curr[parts[i]] = {};
                  }
                  curr = curr[parts[i]];
                }
                curr[parts[parts.length - 1]] = value;
              } else {
                current[key] = value;
              }
            }
            col.set(id, current);
          },
          delete: async () => {
            col.delete(id);
          },
        };
      },
      add: async (data) => {
        const id = `mock_doc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        col.set(id, { ...data });
        return { id };
      },
      orderBy: (field, direction = 'asc') => buildQuery([], { field, direction }),
      where: (field, op, val) => buildQuery([{ field, op, val }]),
      get: async () => {
        const docs = [];
        for (const [id, item] of col.entries()) {
          docs.push({
            id,
            exists: true,
            data: () => JSON.parse(JSON.stringify(item)),
          });
        }
        return {
          docs,
          size: docs.length,
          empty: docs.length === 0,
          forEach: (cb) => docs.forEach(cb),
        };
      },
    };
  }

  runTransaction(callback) {
    const execute = async () => {
      const writes = [];
      const result = await callback({
        get: ref => ref.get(),
        update: (ref, data) => writes.push(() => ref.update(data)),
        set: (ref, data, options) => writes.push(() => ref.set(data, options)),
      });
      for (const write of writes) await write();
      return result;
    };
    const result = (this.pendingTransaction || Promise.resolve()).then(execute);
    this.pendingTransaction = result.catch(() => {});
    return result;
  }

  settings() {
    // no-op for mock compatibility
  }
}

class MockAuth {
  constructor() {
    this.claims = new Map();
    this.users = new Map();
  }

  async setCustomUserClaims(uid, claims) {
    this.claims.set(uid, { ...claims });
  }

  async getUser(uid) {
    const user = this.users.get(uid) || {
      uid,
      email: `${uid}@example.com`,
    };
    const claims = this.claims.get(uid) || {};
    return {
      ...user,
      customClaims: claims,
    };
  }

  async getUserByEmail(email) {
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === email.toLowerCase()) {
        const claims = this.claims.get(user.uid) || {};
        return {
          ...user,
          customClaims: claims,
        };
      }
    }
    const err = new Error(`No user record found for email: ${email}`);
    err.code = 'auth/user-not-found';
    throw err;
  }

  async createUser(userData) {
    const uid = userData.uid || `usr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const user = {
      uid,
      email: userData.email,
      displayName: userData.displayName || '',
      emailVerified: userData.emailVerified || false,
      disabled: userData.disabled || false,
    };
    this.users.set(uid, user);
    return user;
  }

  async listUsers() {
    const users = await Promise.all([...this.users.keys()].map(uid => this.getUser(uid)));
    return { users };
  }

  async deleteUser(uid) {
    this.users.delete(uid);
    this.claims.delete(uid);
  }

  async revokeRefreshTokens(uid) {
    await this.updateUser(uid, { tokensValidAfterTime: new Date().toUTCString() });
  }

  async updateUser(uid, userData) {
    const existing = this.users.get(uid) || { uid };
    const updated = { ...existing, ...userData };
    this.users.set(uid, updated);
    return updated;
  }

  async verifyIdToken(token) {
    if (!token || token === 'invalid_token' || token === 'expired_token' || token === 'malformed') {
      const err = new Error(
        token === 'expired_token'
          ? 'Firebase ID token has expired. Get a fresh ID token from your client app and try again.'
          : 'Decoding Firebase ID token failed. Make sure you passed the entire string JWT which represents an ID token.'
      );
      err.code = token === 'expired_token' ? 'auth/id-token-expired' : 'auth/argument-error';
      throw err;
    }

    let foundUser = this.users.get(token);
    if (!foundUser) {
      for (const u of this.users.values()) {
        if (u.email === token || u.uid === token) {
          foundUser = u;
          break;
        }
      }
    }

    const uid = foundUser ? foundUser.uid : token;
    const email = foundUser ? foundUser.email : `${uid}@scango.pk`;
    const claims = this.claims.get(uid) || { role: 'CUSTOMER' };

    return {
      uid,
      email,
      role: claims.role || 'CUSTOMER',
      ...claims,
    };
  }
}

module.exports = {
  MockFirestore,
  MockAuth,
};
