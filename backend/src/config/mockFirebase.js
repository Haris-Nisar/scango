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

    const buildQuery = (filters = []) => ({
      where: (field, op, val) => buildQuery([...filters, { field, op, val }]),
      limit: (count) => ({
        get: async () => {
          const res = await buildQuery(filters).get();
          return {
            ...res,
            docs: res.docs.slice(0, count),
            size: Math.min(res.size, count),
          };
        },
      }),
      orderBy: () => buildQuery(filters),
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
        return {
          docs: matches,
          size: matches.length,
          empty: matches.length === 0,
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
            col.set(id, { ...col.get(id), ...data });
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
        };
      },
    };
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
    const claims = this.claims.get(uid) || {};
    return {
      uid,
      email: `${uid}@example.com`,
      customClaims: claims,
    };
  }

  async verifyIdToken(token) {
    return {
      uid: token.startsWith('mock_') ? token : 'test_uid',
      email: 'test@example.com',
      role: 'CUSTOMER',
    };
  }
}

module.exports = {
  MockFirestore,
  MockAuth,
};
