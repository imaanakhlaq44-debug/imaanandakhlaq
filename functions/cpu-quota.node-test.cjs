const test = require('node:test');
const assert = require('node:assert/strict');

process.env.GCLOUD_PROJECT ||= 'demo-imaan';
const functions = require('./index.js');

// Cloud Run's cpu_allocation quota for this project in us-central1.
const QUOTA_VCPU = 20;
// Share of a CPU that 'gcf_gen1' gives at each memory size.
const GEN1_CPU = { 256: 1 / 6, 512: 1 / 3 };

const endpoints = Object.entries(functions).map(([name, fn]) => {
  const { cpu, concurrency, maxInstances, availableMemoryMb } = fn.__endpoint;
  const memory = typeof availableMemoryMb === 'number' ? availableMemoryMb : 256;
  return { name, cpu: cpu === 'gcf_gen1' ? GEN1_CPU[memory] : cpu, concurrency, maxInstances };
});

test('every function sets a CPU share and an instance limit', () => {
  assert.ok(endpoints.length > 0);
  for (const { name, cpu, maxInstances } of endpoints) {
    assert.equal(typeof cpu, 'number', `${name} has no known CPU share`);
    assert.equal(typeof maxInstances, 'number', `${name} has no instance limit`);
  }
});

test('one warm instance of every function leaves a third of the quota free', () => {
  const total = endpoints.reduce((sum, { cpu }) => sum + cpu, 0);
  assert.ok(total <= QUOTA_VCPU * (2 / 3), `${total.toFixed(1)} vCPU of ${QUOTA_VCPU}`);
});

test('functions that hash PINs in bulk or under load keep a full CPU', () => {
  for (const name of ['issueStudentPins', 'studentSignIn']) {
    const { cpu, concurrency } = endpoints.find((e) => e.name === name);
    assert.equal(cpu, 1);
    assert.equal(concurrency, 80);
  }
});
