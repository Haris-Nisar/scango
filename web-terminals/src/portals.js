export const PORTALS = {
  admin: { title: 'Admin portal', path: '/manager.html', roles: ['ADMIN', 'STORE_MANAGER'], request: null,
    intro: 'Store overview, products, staff accounts and stations.',
    note: 'For the store manager / admin.' },
  cashier: { title: 'Cashier portal', path: '/cashier.html', roles: ['CASHIER'], request: 'CASHIER',
    intro: 'Find a shopper session and collect payment at the counter.',
    note: 'Cashier accounts are created by the store manager.' },
  gate: { title: 'Gate dashboard', path: '/guard.html', roles: ['GATE_GUARD'], request: 'GATE_GUARD',
    intro: 'Scan receipts and verify exits at the gate.',
    note: 'Gate accounts are created by the store manager under Staff access \u2192 Add gate login.' },
};
export const canOpen = (role, portal) => portal.roles.includes(role);
