import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps the user values and trims the e-mail', () => {
  const config = normalizeConfig({ brand: 'seat', username: ' me@example.com ', password: 'x' });
  assert.equal(config.brand, 'seat');
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, 'x');
});

test('normalizeConfig falls back to cupra for an unknown brand', () => {
  assert.equal(normalizeConfig({ brand: 'audi' }).brand, 'cupra');
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ poll_frequency: '600', low_battery_threshold: '15' });
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_battery_threshold, 15);
});
