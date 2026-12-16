const { count, context } = require('../services/usage.service');

// Estimates document operations observed by this API process only. Direct
// client SDK reads, index billing and internal SDK retries are not visible.
module.exports = function meterFirestore(db) {
  const originals = new WeakMap();
  function wrap(target, transaction) {
    const proxy = new Proxy(target, {
      get(object, key) {
        const fn = object[key];
        if (typeof fn !== 'function') return fn;
        if (key === 'runTransaction') return async (callback, options) => {
          let attempt;
          const value = await object.runTransaction(tx => {
            attempt = { writes: 0 };
            return callback(wrap(tx, attempt));
          }, options);
          count(0, attempt.writes);
          return value;
        };
        if (['collection','doc','where','orderBy','limit','startAfter','select'].includes(key)) {
          return (...args) => wrap(fn.apply(object, args));
        }
        if (key === 'get') return async (...args) => {
          const snap = await fn.apply(object, args.map(arg => originals.get(arg) || arg));
          count(Math.max(1, snap.size ?? 1));
          return snap;
        };
        if (key === 'onSnapshot') return (next, error) => {
          const module = context.getStore() || 'other';
          let first = true;
          return fn.call(object, snap => {
            const n = first ? Math.max(1, snap.size) :
              snap.docChanges().filter(change => change.type !== 'removed').length;
            first = false;
            count(n, 0, module);
            next(snap);
          }, error);
        };
        if (['set','create','update','add','delete'].includes(key)) {
          if (transaction) return (ref, ...args) => {
            fn.call(object, originals.get(ref) || ref, ...args);
            if (key !== 'delete') transaction.writes++;
            return proxy;
          };
          return async (...args) => {
            const value = await fn.apply(object, args);
            if (key !== 'delete') count(0, 1);
            return value;
          };
        }
        return fn.bind(object);
      },
    });
    originals.set(proxy, target);
    return proxy;
  }
  return wrap(db);
};
