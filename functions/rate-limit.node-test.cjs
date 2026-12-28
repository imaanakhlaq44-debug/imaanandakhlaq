const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeRateLimiter, clientAddress, networkOf } = require('./rate-limit.js');

const from = (header, ip) => ({ rawRequest: { ip, headers: { 'x-forwarded-for': header } } });

test('believes the address Google added, not the one the caller sent', () => {
  assert.equal(clientAddress(from('1.1.1.1, 203.0.113.7', '1.1.1.1')), '203.0.113.7');
  assert.equal(clientAddress(from('203.0.113.7')), '203.0.113.7');
  assert.equal(clientAddress({ rawRequest: { ip: '127.0.0.1', headers: {} } }), '127.0.0.1');
  assert.equal(clientAddress({}), 'unknown');
});

test('one IPv6 network is one caller', () => {
  assert.equal(networkOf('2001:db8:1:2:aaaa::1'), '2001:db8:1:2::/64');
  assert.equal(networkOf('2001:0db8:0001:0002:bbbb:0:0:2'), '2001:db8:1:2::/64');
  assert.equal(networkOf('::ffff:203.0.113.7'), '203.0.113.7');
});

test('counts up to the limit, then opens again when the window ends', async () => {
  const docs = new Map();
  let at = 1000;
  const db = {
    collection: () => ({ doc: (id) => id }),
    runTransaction: async (work) => work({
      get: async (id) => ({ exists: docs.has(id), data: () => docs.get(id) }),
      set: (id, data) => docs.set(id, data),
    }),
  };
  const take = makeRateLimiter({ db, now: () => at });
  assert.deepEqual([await take('a', 2, 100), await take('a', 2, 100), await take('a', 2, 100)], [true, true, false]);
  assert.equal(await take('b', 2, 100), true, 'another caller is counted apart');
  assert.equal([...docs.keys()].includes('a'), false, 'the address itself is not stored');
  at = 1101;
  assert.equal(await take('a', 2, 100), true);
});
