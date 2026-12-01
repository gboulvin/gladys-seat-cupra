// Shared fixtures: a fake cloud client, so no test touches the network.
import { createFleet } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';

export const VIN = 'VSSZZZKM0PR000001';

export const STATUS = {
  batteryLevel: 55,
  rangeKm: 210,
  plugged: false,
  charging: false,
  chargeTargetPct: 80,
  climatisationOn: false,
  indoorTemperature: 19.5,
  odometerKm: 12345,
  locked: true,
  doorOpen: false,
};

export const config = normalizeConfig({ username: 'me@example.com', password: 'secret' });

export function fakeCloud(statuses = [STATUS]) {
  const calls = [];
  let reads = 0;
  const api = {
    calls,
    async login() {},
    async listVehicles() {
      return [{ vin: VIN, name: 'My Born', model: 'Born' }];
    },
    async getStatus() {
      return statuses[Math.min(reads++, statuses.length - 1)];
    },
  };
  for (const command of [
    'startCharging',
    'stopCharging',
    'startClimatisation',
    'stopClimatisation',
  ]) {
    api[command] = async (vin) => calls.push([command, vin]);
  }
  return api;
}

export function fakeFleet(statuses) {
  const cloud = fakeCloud(statuses);
  return { fleet: createFleet({ createClient: () => cloud }), cloud };
}
