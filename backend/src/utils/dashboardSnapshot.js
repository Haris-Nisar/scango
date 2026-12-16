// Share each dashboard query across terminals in this process. Never use
// these snapshots to authorize a payment, an exit or a station update.
const feeds = new Map();

function dashboardSnapshot(key, query, idleMs = 90000) {
  if (!query.onSnapshot) return query.get(); // In-memory test database
  let feed = feeds.get(key);
  if (!feed) {
    if (feeds.size >= 64) throw Object.assign(new Error('Dashboard busy'), { statusCode: 503 });
    feed = {};
    feeds.set(key, feed);
    const close = () => {
      clearTimeout(feed.idle);
      clearTimeout(feed.timeout);
      feed.stop?.();
      feeds.delete(key);
    };
    feed.ready = new Promise((resolve, reject) => {
      const fail = error => {
        clearTimeout(feed.timeout);
        feed.error = error;
        feed.stop?.();
        feed.stop = null;
        // A failing query must not reconnect on every browser poll.
        clearTimeout(feed.idle);
        feed.idle = setTimeout(close, 60000);
        feed.idle.unref();
        reject(error);
      };
      feed.timeout = setTimeout(() => fail(Object.assign(
        new Error('Dashboard data unavailable'), { statusCode: 503 }
      )), 15000);
      try {
        feed.stop = query.onSnapshot(snapshot => {
          clearTimeout(feed.timeout);
          feed.latest = snapshot;
          resolve();
        }, fail);
      } catch (error) {
        fail(error);
      }
    });
  }
  if (!feed.error) {
    clearTimeout(feed.idle);
    feed.idle = setTimeout(() => {
      feed.stop();
      feeds.delete(key);
    }, idleMs);
    feed.idle.unref();
  }
  return feed.ready.then(() => {
    if (feed.error) throw feed.error;
    return feed.latest;
  });
}

module.exports = dashboardSnapshot;
