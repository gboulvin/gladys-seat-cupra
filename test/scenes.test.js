import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDevice, TRIGGERS } from '../src/devices/vehicle.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { STATUS, VIN, config, fakeFleet } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);

const deviceId = (gladys) =>
  buildDevice(gladys, { vin: VIN, name: 'My Born', model: 'Born' }).external_id;

test('control_vehicle runs the chosen command and returns declared outputs', async () => {
  const gladys = createFakeGladys();
  const { fleet, cloud } = fakeFleet();
  const outputs = await SCENE_ACTIONS.control_vehicle(gladys, {
    fields: { vehicle: deviceId(gladys), action: 'start_climatisation' },
    config,
    fleet,
  });
  assert.deepEqual(outputs, { sent: true });
  assert.deepEqual(cloud.calls, [['startClimatisation', VIN]]);
  const declared = keysOf(declaration('scene_actions', 'control_vehicle').outputs);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key));
});

test('control_vehicle offers exactly the commands it handles', async () => {
  const options = declaration('scene_actions', 'control_vehicle')
    .fields.find((f) => f.key === 'action')
    .options.map((o) => o.value);
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  for (const action of options) {
    await SCENE_ACTIONS.control_vehicle(gladys, {
      fields: { vehicle: deviceId(gladys), action },
      config,
      fleet,
    });
  }
});

test('control_vehicle fails on an unknown vehicle or action', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  await assert.rejects(
    SCENE_ACTIONS.control_vehicle(gladys, {
      fields: { vehicle: 'nope', action: 'start_charging' },
      config,
      fleet,
    }),
    /Unknown vehicle/,
  );
  await assert.rejects(
    SCENE_ACTIONS.control_vehicle(gladys, {
      fields: { vehicle: deviceId(gladys), action: 'fly' },
      config,
      fleet,
    }),
    /Unknown action/,
  );
});

test('refresh_vehicles reads the cloud and reports the vehicle count', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet();
  assert.deepEqual(await SCENE_ACTIONS.refresh_vehicles(gladys, { config, fleet }), {
    vehicles: 1,
  });
  assert.equal(gladys.fake.lastState(`${deviceId(gladys)}:battery-level`), STATUS.batteryLevel);
});

test('scene event data only carries keys the trigger declares', async () => {
  const gladys = createFakeGladys();
  const { fleet } = fakeFleet([
    { ...STATUS, batteryLevel: 21 },
    { ...STATUS, batteryLevel: 20, plugged: true },
  ]);
  await fleet.refresh(gladys, config);
  await fleet.refresh(gladys, config);
  const fired = new Set(gladys.fake.sceneEvents.map((e) => e.key));
  assert.deepEqual([...fired].sort(), [TRIGGERS.CHARGER_CONNECTED, TRIGGERS.LOW_BATTERY].sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declaration('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(typeof value !== 'object', `${key}: data.${name} must be a primitive`);
    }
    assert.equal(data.device, deviceId(gladys));
  }
});
