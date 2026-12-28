const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makePhoneLogin } = require('./phone-login.js');

class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }

function setup(emails, checkPassword) {
  const query = { where: () => query, limit: () => query, get: async () => ({ docs: emails.map((e) => ({ get: () => e })) }) };
  return makePhoneLogin({
    db: { collection: () => query }, HttpsError, take: async () => true, clientAddress: () => 'a', checkPassword,
  });
}
const ask = (login, password = 'pw') => login({ data: { phone: '+923001234567', password } });

test('an unknown number is checked against a new address every time', async () => {
  const asked = [];
  const login = setup([], async (email) => { asked.push(email); return false; });
  assert.deepEqual(await ask(login), { email: null });
  assert.deepEqual(await ask(login), { email: null });
  assert.equal(new Set(asked).size, 2);
});

test('only the account the password opens is named', async () => {
  const login = setup(['a@x.test', 'b@x.test'], async (email, pw) => email === 'b@x.test' && pw === 'right');
  assert.deepEqual(await ask(login, 'wrong'), { email: null });
  assert.deepEqual(await ask(login, 'right'), { email: 'b@x.test' });
});

test('a fault is not reported as a wrong password', async () => {
  const login = setup(['a@x.test'], async () => { throw new Error('down'); });
  await assert.rejects(ask(login), { code: 'unavailable' });
});
