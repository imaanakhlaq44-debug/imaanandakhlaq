// Phone-number login: the account email behind a phone number, for somebody
// who already knows that account's password.
//
// This used to answer for a phone number alone, so anybody could turn a list
// of numbers into a list of email addresses. The password is checked here,
// against Firebase Auth, before anything is said; a wrong password and an
// unknown number get the same empty answer.

const { randomUUID } = require('node:crypto');

// The web app's own Firebase key, which every page of the site already sends.
// It names the project and unlocks nothing by itself.
const WEB_API_KEY = 'AIzaSyA4MrV-oXhK_johreyzIucti5RFrKcvyG8';

const WINDOW_MS = 15 * 60 * 1000;
const PER_ADDRESS = 60;
const PER_PHONE = 10;
// Two people can have typed the same number, and one of them may have done it
// to get in the other's way, so more than the first match is tried.
const MAX_MATCHES = 5;

/** Does this email and password open an account? */
function passwordChecker() {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const base = emulator
    ? 'http://' + emulator + '/identitytoolkit.googleapis.com'
    : 'https://identitytoolkit.googleapis.com';
  return async (email, password) => {
    const res = await fetch(base + '/v1/accounts:signInWithPassword?key=' + WEB_API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: false }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return true;
    const body = await res.json().catch(() => null);
    const reason = String((body && body.error && body.error.message) || '');
    if (/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|USER_DISABLED|INVALID_EMAIL|MISSING_PASSWORD)/.test(reason)) {
      return false;
    }
    const err = new Error('Password check failed: ' + (reason || res.status));
    err.tooMany = /^TOO_MANY_ATTEMPTS/.test(reason);
    throw err;
  };
}

function makePhoneLogin({ db, HttpsError, take, clientAddress, checkPassword = passwordChecker() }) {
  return async (request) => {
    const data = request.data || {};
    const raw = String(data.phone || '').trim();
    const password = typeof data.password === 'string' ? data.password : '';

    // Accept digits, +, spaces, dashes, parentheses: same shapes the app collects.
    if (raw.length < 7 || raw.length > 20 || !/^\+?[\d\s\-()]+$/.test(raw)) {
      throw new HttpsError('invalid-argument', 'Invalid phone number.');
    }
    // A page from before the password was asked for. It shows "no account found
    // for this phone number, try email login", which is the way in it has left.
    if (!password || password.length > 4096) return { email: null };

    const tooMany = () => new HttpsError('resource-exhausted', 'Too many tries. Wait a few minutes, or sign in with your email.');
    if (!(await take('phone-login:address:' + clientAddress(request), PER_ADDRESS, WINDOW_MS))) throw tooMany();
    if (!(await take('phone-login:phone:' + raw.replace(/\D/g, ''), PER_PHONE, WINDOW_MS))) throw tooMany();

    // Registration stored phones verbatim, sometimes with and sometimes
    // without a leading +, so both forms count.
    const forms = [raw, raw.startsWith('+') ? raw.slice(1) : '+' + raw];
    const snap = await db.collection('users').where('phone', 'in', forms).limit(MAX_MATCHES).get();
    const emails = [...new Set(snap.docs.map((d) => d.get('email')).filter((e) => typeof e === 'string' && e))];

    try {
      for (const email of emails) {
        if (await checkPassword(email, password)) return { email };
      }
      // An unknown number takes as long to answer as a known one. A new address
      // every time: Firebase refuses one address after five wrong passwords, and
      // a refusal here would tell unknown numbers from known ones.
      if (!emails.length) await checkPassword(randomUUID() + '@phone-login.invalid', password);
    } catch (err) {
      if (err.tooMany) throw tooMany();
      console.error('lookupEmailByPhone:', err.message);
      throw new HttpsError('unavailable', 'Phone login is not answering. Try again, or sign in with your email.');
    }
    return { email: null };
  };
}

module.exports = { makePhoneLogin };
