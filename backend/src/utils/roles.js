// Store Manager and Admin are one role. Accounts created before the merge may still
// carry the legacy STORE_MANAGER claim; treat them as ADMIN everywhere.
const normalizeRole = (role) => (role === 'STORE_MANAGER' ? 'ADMIN' : role);
module.exports = { normalizeRole };
