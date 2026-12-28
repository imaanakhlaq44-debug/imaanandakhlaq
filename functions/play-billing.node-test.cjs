const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeVerifyPlaySubscription, judge } = require('./play-billing.js');

class HttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const NOW = new Date('2026-11-16T12:00:00Z');
const TOKEN = 'token-' + 'x'.repeat(40);

function setup(body, { status = 200, fail = false } = {}) {
  const docs = new Map();
  const db = {
    collection: (c) => ({ doc: (id) => `${c}/${id}` }),
    runTransaction: async (work) => work({
      get: async (key) => ({ exists: docs.has(key), get: (field) => (docs.get(key) || {})[field] }),
      set: (key, data) => {
        const old = docs.get(key) || {};
        const individual = data.individual && { ...(old.individual || {}), ...data.individual };
        docs.set(key, { ...old, ...data, ...(individual ? { individual } : {}) });
      },
    }),
  };
  const calls = [];
  const verify = makeVerifyPlaySubscription({
    db,
    HttpsError,
    now: () => NOW,
    fetchSubscription: async (pkg, token) => {
      calls.push([pkg, token]);
      if (fail) throw new Error('network');
      return { status, body };
    },
  });
  return { verify, docs, calls };
}

const activeBody = {
  subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
  lineItems: [{ productId: 'imaan_individual', expiryTime: '2026-12-16T12:00:00Z' }],
};

test('an active Play subscription unlocks and is recorded for the account', async () => {
  const { verify, docs, calls } = setup(activeBody);
  const r = await verify({ auth: { uid: 'kid' }, data: { purchaseToken: TOKEN } });
  assert.equal(r.active, true);
  assert.deepEqual(calls, [['com.imaanakhlaq', TOKEN]]);
  const e = docs.get('entitlements/kid').individual;
  assert.equal(e.active, true);
  assert.equal(e.expiryTime, '2026-12-16T12:00:00.000Z');
  assert.equal(e.tokenHash.length, 64);
  assert.equal(JSON.stringify(e).includes(TOKEN), false, 'raw token never in the readable doc');
});

test('one subscription unlocks one account', async () => {
  const { verify, docs } = setup(activeBody);
  await verify({ auth: { uid: 'buyer' }, data: { purchaseToken: TOKEN } });
  const r = await verify({ auth: { uid: 'friend' }, data: { purchaseToken: TOKEN } });
  assert.equal(r.active, true, 'the phone still hears what Play says');
  assert.equal(docs.has('entitlements/friend'), false);
  assert.equal([...docs].find(([k]) => k.startsWith('play_tokens/'))[1].uid, 'buyer');
  await verify({ auth: { uid: 'buyer' }, data: { purchaseToken: TOKEN } });
  assert.equal(docs.get('entitlements/buyer').individual.active, true);
});

test('an account unlocked by a token that is not its own is locked again', async () => {
  const { verify, docs } = setup(activeBody);
  await verify({ auth: { uid: 'buyer' }, data: { purchaseToken: TOKEN } });
  const { tokenHash } = docs.get('entitlements/buyer').individual;
  docs.set('entitlements/friend', { individual: { active: true, tokenHash } });
  await verify({ auth: { uid: 'friend' }, data: { purchaseToken: TOKEN } });
  assert.equal(docs.get('entitlements/friend').individual.active, false);
});

test('guests are verified without writing anything', async () => {
  const { verify, docs } = setup(activeBody);
  const r = await verify({ data: { purchaseToken: TOKEN } });
  assert.equal(r.active, true);
  assert.equal(docs.size, 0);
});

test('expired, unknown or other-product tokens do not unlock', async () => {
  assert.equal(judge({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED', lineItems: [{ productId: 'imaan_individual', expiryTime: '2026-11-01T00:00:00Z' }] }, 'imaan_individual', NOW).active, false);
  assert.equal(judge(null, 'imaan_individual', NOW).active, false);
  assert.equal(judge({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems: [{ productId: 'other', expiryTime: '2027-01-01T00:00:00Z' }] }, 'imaan_individual', NOW).active, false);
  assert.equal(judge({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD', lineItems: [{ productId: 'imaan_individual', expiryTime: '2027-01-01T00:00:00Z' }] }, 'imaan_individual', NOW).active, false);
});

test('a cancelled subscription keeps access until its paid period ends', () => {
  const body = { subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', lineItems: [{ productId: 'imaan_individual', expiryTime: '2026-11-20T00:00:00Z' }] };
  assert.equal(judge(body, 'imaan_individual', NOW).active, true);
  assert.equal(judge(body, 'imaan_individual', new Date('2026-11-21T00:00:00Z')).active, false);
});

test('a token Play does not know is simply inactive', async () => {
  const { verify } = setup(null, { status: 404 });
  const r = await verify({ data: { purchaseToken: TOKEN } });
  assert.equal(r.active, false);
});

test('bad input and Play outages are clear errors', async () => {
  const { verify } = setup(activeBody);
  await assert.rejects(verify({ data: {} }), { code: 'invalid-argument' });
  await assert.rejects(verify({ data: { purchaseToken: TOKEN, productId: 'gold_coins' } }), { code: 'invalid-argument' });
  const down = setup(activeBody, { fail: true });
  await assert.rejects(down.verify({ data: { purchaseToken: TOKEN } }), { code: 'unavailable' });
});
