// How often one caller may try something that needs no sign-in.
//
// Phone login and the roll-number + PIN login both answer before anyone has
// signed in, so nothing but a count stands between them and a script that
// tries every number. The count is one document per key in /rate_limits,
// closed to every client in firestore.rules.
const { createHash } = require('node:crypto');

/**
 * The caller's address as Google's front end saw it.
 *
 * X-Forwarded-For arrives as "<whatever the caller sent>, <real address>", so
 * only the LAST entry can be believed; request.ip is the first one, which a
 * script can set to anything. An IPv6 home network owns a whole /64, so
 * those are cut to their first four groups.
 */
function clientAddress(request) {
  const raw = (request && request.rawRequest) || {};
  const header = raw.headers && raw.headers['x-forwarded-for'];
  const chain = String(Array.isArray(header) ? header.join(',') : header || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  const address = chain.length ? chain[chain.length - 1] : String(raw.ip || 'unknown');
  return networkOf(address);
}

function networkOf(address) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];
  if (!address.includes(':')) return address;
  const [head, tail] = address.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined
    ? left
    : left.concat(Array(Math.max(0, 8 - left.length - right.length)).fill('0'), right);
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/**
 * take(key, max, windowMs): counts this try and says whether it may go ahead.
 * Counted in a transaction, so tries sent all at once are still counted one
 * by one.
 */
function makeRateLimiter({ db, now = () => Date.now() }) {
  return async function take(key, max, windowMs) {
    // Hashed so the collection is not a list of addresses and phone numbers.
    const id = createHash('sha256').update(key).digest('hex');
    const ref = db.collection('rate_limits').doc(id);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const at = now();
      const row = snap.exists ? snap.data() : null;
      const open = row && row.reset_at > at;
      const count = open ? row.count : 0;
      if (count >= max) return false;
      tx.set(ref, { count: count + 1, reset_at: open ? row.reset_at : at + windowMs });
      return true;
    });
  };
}

module.exports = { makeRateLimiter, clientAddress, networkOf };
