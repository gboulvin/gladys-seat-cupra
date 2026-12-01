import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, normalizeStatus } from '../src/api.js';

const jwt = (sub) => `h.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.s`;
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

test('normalizeStatus maps the cloud answer and keeps unknowns null', () => {
  const status = normalizeStatus({
    engines: { primary: { levelPct: 64, rangeKm: '250' } },
    services: { charging: { status: 'Charging', plugStatus: 'Connected', targetPct: 80 } },
    access: { doorLockStatus: 'locked', doors: { frontLeft: 'closed' } },
    measurements: { mileageKm: 1000 },
  });
  assert.equal(status.batteryLevel, 64);
  assert.equal(status.rangeKm, 250);
  assert.equal(status.charging, true);
  assert.equal(status.plugged, true);
  assert.equal(status.locked, true);
  assert.equal(status.doorOpen, false);
  assert.equal(status.climatisationOn, null);
  assert.deepEqual(normalizeStatus().batteryLevel, null);
});

test('the client logs in once, then sends the bearer token', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push([url, init.headers?.authorization]);
    if (url.includes('/token')) return reply(200, { access_token: jwt('user-1') });
    return reply(200, { vehicles: [{ vin: 'V1', vehicleNickname: 'Car' }] });
  };
  const api = createApiClient({ username: 'a', password: 'b', fetchImpl });
  assert.deepEqual(await api.listVehicles(), [{ vin: 'V1', name: 'Car', model: '' }]);
  await api.listVehicles();
  assert.equal(seen.filter(([url]) => url.includes('/token')).length, 1);
  assert.match(seen.at(-1)[0], /users\/user-1\/garage/);
  assert.ok(seen.at(-1)[1].startsWith('Bearer '));
});

test('an expired token (401) triggers one new login', async () => {
  let logins = 0;
  let first = true;
  const fetchImpl = async (url) => {
    if (url.includes('/token')) {
      logins += 1;
      return reply(200, { access_token: jwt('u') });
    }
    if (first) {
      first = false;
      return reply(401, {});
    }
    return reply(200, { vehicles: [] });
  };
  const api = createApiClient({ username: 'a', password: 'b', fetchImpl });
  assert.deepEqual(await api.listVehicles(), []);
  assert.equal(logins, 2);
});

test('a refused login is an error that never contains the password', async () => {
  const api = createApiClient({
    username: 'a',
    password: 'hunter2',
    fetchImpl: async () => reply(401, {}),
  });
  await assert.rejects(
    api.login(),
    (err) => /refused/.test(err.message) && !/hunter2/.test(err.message),
  );
});

test('commands are POSTed to the vehicle', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push([init.method, url]);
    return url.includes('/token') ? reply(200, { access_token: jwt('u') }) : reply(204, {});
  };
  const api = createApiClient({ username: 'a', password: 'b', fetchImpl });
  await api.startCharging('V1');
  assert.match(calls.at(-1)[1], /vehicles\/V1\/charging\/requests\/start$/);
  assert.equal(calls.at(-1)[0], 'POST');
});
