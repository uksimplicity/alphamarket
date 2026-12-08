const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./support/load-ts.cjs');
const { parseFareRules } = load('src/components/admin/rideFares.ts');
const originalFetch = global.fetch, originalBase = process.env.NEXT_PUBLIC_API_BASE_URL;
afterEach(() => { global.fetch = originalFetch; if (originalBase === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL; else process.env.NEXT_PUBLIC_API_BASE_URL = originalBase; });
const call = (method, vehicle, body, token = 'Bearer admin') => load('src/app/api/admin/ride-fares/route.ts')[method](new Request(`https://web.example/api/admin/ride-fares${vehicle ? '?vehicle=' + vehicle : ''}`, { method, headers: { Authorization: token, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }));

test('fare list accepts empty and configured rules and rejects ambiguous responses', () => {
  assert.deepEqual(parseFareRules({ success: true, data: [] }), {});
  assert.equal(parseFareRules({ data: [{ vehicle_type: 'car', base_fare: 500 }] }).car.base_fare, 500);
  for (const response of [{}, { data: [{ vehicle_type: 'car' }, { vehicle_type: 'car' }] }, { data: [{ vehicle_type: 'plane' }] }]) assert.throws(() => parseFareRules(response));
});

test('fare saves forward the selected vehicle, validated values and admin authorization', async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'https://backend.example/api/v1';
  global.fetch = async (url, init) => {
    assert.equal(url, 'https://backend.example/api/v1/admin/ride/fares/car');
    assert.equal(init.headers.Authorization, 'Bearer admin');
    assert.deepEqual(JSON.parse(init.body), { base_fare: 500, per_km: 100, is_active: true });
    return Response.json({ success: true });
  };
  assert.equal((await call('PUT', 'car', { base_fare: 500, per_km: 100, is_active: true })).status, 200);
});

test('invalid fare writes are rejected before reaching the backend', async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'https://backend.example/api/v1';
  let calls = 0; global.fetch = async () => { calls++; return Response.json({ success: true }); };
  assert.equal((await call('GET', null, null, '')).status, 401);
  for (const [vehicle, body] of [['plane', { base_fare: 1 }], ['car', { base_fare: -1 }], ['car', { seats: 1.5 }], ['car', { is_active: 'true' }], ['car', { unexpected: 1 }]]) assert.equal((await call('PUT', vehicle, body)).status, 400);
  assert.equal(calls, 0);
});
