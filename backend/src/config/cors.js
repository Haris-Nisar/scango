/**
 * CORS allowlist.
 *
 * CORS_ORIGINS: comma-separated list of exact origins allowed to call the API
 * from a browser, e.g. "https://scango-terminals.example.com,https://admin.example.com".
 * ALLOWED_ORIGINS is still read as a legacy alias. A wildcard "*" is ignored.
 *
 * In NODE_ENV=test or development, any http(s)://localhost / 127.0.0.1 origin
 * (any port) is also allowed. Requests without an Origin header (mobile app,
 * curl, server-to-server) are not subject to CORS and are allowed.
 */

const LOCALHOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

function parseOrigins(raw) {
  return String(raw || '')
    .split(',')
    .map(o => o.trim().replace(/\/$/, ''))
    .filter(o => o && o !== '*');
}

function getAllowedOrigins() {
  return parseOrigins(process.env.CORS_ORIGINS || process.env.ALLOWED_ORIGINS);
}

function isLocalDevEnv() {
  const env = process.env.NODE_ENV || 'development';
  return env === 'test' || env === 'development';
}

function isOriginAllowed(origin) {
  if (!origin) return true;
  const normalized = origin.replace(/\/$/, '');
  if (getAllowedOrigins().includes(normalized)) return true;
  return isLocalDevEnv() && LOCALHOST_RE.test(normalized);
}

const corsOptions = {
  origin(origin, callback) {
    // false => no CORS headers are sent, so the browser blocks the response.
    callback(null, isOriginAllowed(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  exposedHeaders: ['X-Usage-Tier'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-mock-role', 'x-mock-uid'],
};

module.exports = { corsOptions, isOriginAllowed, parseOrigins };
