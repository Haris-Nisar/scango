/**
 * Start of the store-local day as an ISO string. "Today" begins at store-local midnight
 * (STORE_UTC_OFFSET_MINUTES, default +300 = Pakistan Standard Time).
 */
function storeDayStartIso(now = new Date()) {
  const offsetMs = (Number.isFinite(Number(process.env.STORE_UTC_OFFSET_MINUTES))
    ? Number(process.env.STORE_UTC_OFFSET_MINUTES) : 300) * 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;
  return new Date(Math.floor((now.getTime() + offsetMs) / dayMs) * dayMs - offsetMs).toISOString();
}

module.exports = { storeDayStartIso };
