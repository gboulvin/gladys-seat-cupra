import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDevice } from '../src/devices/vehicle.js';
import { VEHICLE_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { VIN, config, fakeFleet } from './helpers.js';

const gladys = createFakeGladys();
const widget = WIDGETS[VEHICLE_STATUS_WIDGET];
const device = buildDevice(gladys, { vin: VIN, name: 'My Born', model: 'Born' });

async function content(settings = { vehicle: device.external_id }) {
  const { fleet } = fakeFleet();
  await fleet.refresh(gladys, config);
  return {
    fleet,
    content: await widget.get(gladys, { settings, language: 'en', units: 'metric', config, fleet }),
  };
}

test('the vehicle_status content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent((await content()).content), []);
});

test('without a chosen vehicle the widget asks for one', async () => {
  const { content: empty } = await content({});
  assert.deepEqual(validateWidgetContent(empty), []);
});

test('the live tiles reference features the vehicle publishes', async () => {
  const featureIds = new Set(device.features.map((f) => f.external_id));
  const tiles = (await content()).content.components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature), tile.device_feature);
});

test('every button action is handled and answers a short toast', async () => {
  const { fleet, content: body } = await content();
  const buttons = body.components.filter((c) => c.type === 'button' && c.action);
  assert.equal(buttons.length, 2);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      settings: {},
      config,
      fleet,
    });
    assert.ok(message.en && message.fr && message.de && message.es);
    assert.ok(message.en.length <= 200);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { fleet } = fakeFleet();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config, fleet }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
