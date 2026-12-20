// Small success / failure popups shared by every staff terminal.
const STYLE_ID = 'toast-styles';
const css = `
#toast-stack{position:fixed;top:16px;right:16px;z-index:10000;display:flex;flex-direction:column;gap:10px;max-width:min(380px,calc(100vw - 32px));pointer-events:none}
.toast{pointer-events:auto;display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:12px;color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.28);animation:toast-in .2s ease-out}
.toast-success{background:#15803d}.toast-error{background:#b91c1c}
.toast-icon{font-size:16px;line-height:1.2}.toast-text{flex:1;word-break:break-word}
.toast button{background:none;border:0;color:inherit;font-size:18px;line-height:1;cursor:pointer;padding:0 2px;opacity:.85}
.toast.leaving{opacity:0;transform:translateX(12px);transition:.2s}
@keyframes toast-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.toast{animation:none}}`;

function stack() {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }
  let node = document.getElementById('toast-stack');
  if (!node) {
    node = document.createElement('div');
    node.id = 'toast-stack';
    document.body.appendChild(node);
  }
  return node;
}

export function showToast(message, type = 'success') {
  if (typeof document === 'undefined' || !document.body) return;
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = type === 'error' ? '\u2716' : '\u2714';
  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = message;
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss');
  close.textContent = '\u00d7';
  const dismiss = () => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 220);
  };
  close.onclick = dismiss;
  toast.append(icon, text, close);
  const host = stack();
  host.appendChild(toast);
  while (host.children.length > 4) host.firstChild.remove();
  setTimeout(dismiss, type === 'error' ? 7000 : 4000);
}

export const toastSuccess = message => showToast(message, 'success');
export const toastError = message => showToast(message, 'error');
