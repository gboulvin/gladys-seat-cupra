import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { MissingCredentialsError, createFleet } from '../src/devices/index.js';
import { FEATURE, buildDevice, eventsFromChange } from '../src/devices/vehicle.js';
import { STATUS, VIN, config, fakeFleet } from './helpers.js';

const vehicle = { vin: VIN, name: 'My Born', model: 'Born' };

test('Gladys accepts the discovery payload of a vehicle', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  await gladys.publishDiscoveredDevices(await fleet.scan(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(gladys.fake.discoveredDevices[0].name, 'My Born');
});

test('every feature carries the columns Gladys needs to create it', () => {
  const device = buildDevice(createFakeGladys(), vehicle);
  for (const feature of device.features) {
    const where = feature.name;
    assert.ok(feature.name, `${where}: name`);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
    assert.ok(feature.min <= feature.max, `${where}: min <= max`);
    assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
    assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
  }
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('only charging and climatisation are writable', () => {
  const device = buildDevice(createFakeGladys(), vehicle);
  const writable = device.features
    .filter((f) => !f.read_only)
    .map((f) => f.external_id.split(':').pop());
  assert.deepEqual(writable.sort(), [FEATURE.CHARGING, FEATURE.CLIMATE].sort());
});

test('the external id is built from the VIN, not from the name', () => {
  const gladys = createFakeGladys();
  const renamed = buildDevice(gladys, { ...vehicle, name: 'Another name' });
  assert.equal(renamed.external_id, buildDevice(gladys, vehicle).external_id);
  assert.ok(renamed.external_id.endsWith(VIN));
});

test('refresh publishes every known state, and only changes afterwards', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  await fleet.refresh(gladys, config);
  const device = buildDevice(gladys, vehicle).external_id;
  assert.equal(gladys.fake.lastState(`${device}:${FEATURE.BATTERY}`), 55);
  assert.equal(gladys.fake.lastState(`${device}:${FEATURE.LOCKED}`), 1);
  const first = gladys.fake.states.length;
  await fleet.refresh(gladys, config);
  assert.equal(gladys.fake.states.length, first, 'unchanged states are not re-sent');
});

test('unknown values are not published', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet([{ ...STATUS, batteryLevel: null }]);
  await fleet.refresh(gladys, config);
  const device = buildDevice(gladys, vehicle).external_id;
  assert.equal(gladys.fake.lastState(`${device}:${FEATURE.BATTERY}`), undefined);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  assert.equal(await fleet.poll(gladys, config), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await fleet.poll(gladys, config), false, `skipped at ${minute} min`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await fleet.poll(gladys, config), true);
});

test('a failing vehicle read is reported, and retried at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  let fail = true;
  const client = {
    listVehicles: async () => [vehicle],
    getStatus: async () => {
      if (fail) throw new Error('cloud down');
      return STATUS;
    },
  };
  const fleet = createFleet({ createClient: () => client });
  await assert.rejects(fleet.poll(gladys, config), /cloud down/);
  fail = false;
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await fleet.poll(gladys, config), true);
});

test('the fleet refuses to call the cloud without credentials', async () => {
  const fleet = createFleet({ createClient: () => assert.fail('no client expected') });
  await assert.rejects(
    fleet.scan(createFakeGladys(), { ...config, password: '' }),
    MissingCredentialsError,
  );
});

test('setValue on the charging feature starts and stops the charge', async () => {
  const gladys = createFakeGladys();
  const { fleet, cloud } = fakeFleet();
  await fleet.scan(gladys, config);
  const device = { external_id: buildDevice(gladys, vehicle).external_id };
  const feature = { external_id: `${device.external_id}:${FEATURE.CHARGING}` };
  await fleet.setValue(gladys, config, device, feature, 1);
  await fleet.setValue(gladys, config, device, feature, 0);
  assert.deepEqual(cloud.calls, [
    ['startCharging', VIN],
    ['stopCharging', VIN],
  ]);
  assert.equal(gladys.fake.lastState(feature.external_id), 0);
});

test('setValue refuses a read-only feature', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  await fleet.scan(gladys, config);
  const device = { external_id: buildDevice(gladys, vehicle).external_id };
  await assert.rejects(
    fleet.setValue(
      gladys,
      config,
      device,
      { external_id: `${device.external_id}:${FEATURE.BATTERY}` },
      1,
    ),
    /read-only/,
  );
});

test('scene events: one per transition, none on the first read', () => {
  const opts = { lowBatteryThreshold: 20 };
  assert.deepEqual(eventsFromChange(undefined, STATUS, opts), []);
  const charging = { ...STATUS, plugged: true, charging: true };
  const done = eventsFromChange(charging, { ...charging, charging: false, batteryLevel: 80 }, opts);
  assert.deepEqual(
    done.map((e) => e.key),
    ['charging_finished'],
  );
  const plug = eventsFromChange(STATUS, { ...STATUS, plugged: true }, opts);
  assert.deepEqual(
    plug.map((e) => e.key),
    ['charger_connected'],
  );
  const low = eventsFromChange(
    { ...STATUS, batteryLevel: 21 },
    { ...STATUS, batteryLevel: 20 },
    opts,
  );
  assert.deepEqual(
    low.map((e) => e.key),
    ['low_battery'],
  );
  assert.deepEqual(
    eventsFromChange({ ...STATUS, batteryLevel: 19 }, { ...STATUS, batteryLevel: 18 }, opts),
    [],
  );
});

test('refresh fires the scene events with the device external_id', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet([STATUS, { ...STATUS, plugged: true }]);
  await fleet.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await fleet.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'charger_connected');
  assert.equal(gladys.fake.sceneEvents[0].data.device, buildDevice(gladys, vehicle).external_id);
});
