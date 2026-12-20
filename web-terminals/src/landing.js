import { StaffAuth } from './api.js';
import { PORTALS, canOpen } from './portals.js';

const user = StaffAuth.getUser();
for (const card of document.querySelectorAll('[data-portal]')) {
  const portal = PORTALS[card.dataset.portal];
  if (user && canOpen(user.role, portal)) {
    card.href = portal.path;
    card.querySelector('[data-cta]').textContent = 'Open as ' + (user.name || user.email);
  }
}
