// -----------------------------------------------------------------------------
// Fleet: the vehicles of the user's SEAT / CUPRA account.
//
// One device per vehicle, found through the cloud on scan. The fleet owns the
// cloud client (one login shared by every vehicle), the last known status of
// each vehicle, and the three things done with it: publish the states, fire
// the scene events, run the commands.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createApiClient } from '../api.js';
import {
  DEVICE_TYPE,
  FEATURE,
  buildDevice,
  eventsFromChange,
  statesFromStatus,
} from './vehicle.js';

const logger = createLogger({ name: 'fleet' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
// States are re-sent unchanged every 30 minutes, to stay recently dated.
const HEARTBEAT_MS = 30 * 60 * 1000;

export const COMMANDS = [
  'start_charging',
  'stop_charging',
  'start_climatisation',
  'stop_climatisation',
];

export class MissingCredentialsError extends Error {
  constructor() {
    super('Fill in the e-mail and the password of your account in the configuration');
  }
}

export function createFleet({ createClient = createApiClient } = {}) {
  /** @type {Map<string, { vin: string, name: string, model: string }>} */
  const vehicles = new Map();
  /** @type {Map<string, object>} last normalized status, by VIN */
  const statuses = new Map();
  let client = null;
  let clientKey = null;
  let lastRefresh = null;

  function clientFor(config) {
    if (!config.username || !config.password) {
      throw new MissingCredentialsError();
    }
    const key = JSON.stringify([config.brand, config.username, config.password]);
    if (key !== clientKey) {
      client = createClient({
        brand: config.brand,
        username: config.username,
        password: config.password,
      });
      clientKey = key;
      // New account: the vehicles and statuses of the old one are void.
      vehicles.clear();
      statuses.clear();
    }
    return client;
  }

  const vinOfDevice = (gladys, externalId) =>
    [...vehicles.keys()].find((vin) => gladys.externalIds(DEVICE_TYPE, vin).device === externalId);

  return {
    vehicles,
    statuses,

    /** Fetch the vehicles of the account and return their discovery payloads. */
    async scan(gladys, config) {
      const found = await clientFor(config).listVehicles();
      vehicles.clear();
      for (const vehicle of found) {
        vehicles.set(vehicle.vin, vehicle);
      }
      return found.map((vehicle) => buildDevice(gladys, vehicle));
    },

    /** Check the credentials: resolves the number of vehicles. */
    async testConnection(config) {
      const api = clientFor(config);
      await api.login();
      return (await api.listVehicles()).length;
    },

    vinOfDevice,

    /** Cached status of a device, `undefined` before its first read. */
    statusOfDevice(gladys, externalId) {
      return statuses.get(vinOfDevice(gladys, externalId));
    },

    /**
     * Read every vehicle, publish the changed states and fire the scene
     * events. A vehicle that fails is logged and does not stop the others;
     * the error of the last failure is rethrown so the poll shows as failed.
     */
    async refresh(gladys, config) {
      const api = clientFor(config);
      if (vehicles.size === 0) {
        for (const vehicle of await api.listVehicles()) {
          vehicles.set(vehicle.vin, vehicle);
        }
      }
      let failure = null;
      for (const vin of vehicles.keys()) {
        try {
          const status = await api.getStatus(vin);
          const events = eventsFromChange(statuses.get(vin), status, {
            lowBatteryThreshold: config.low_battery_threshold,
          });
          statuses.set(vin, status);
          await gladys.publishChangedStates(statesFromStatus(gladys, vin, status), {
            heartbeat: HEARTBEAT_MS,
          });
          const device = gladys.externalIds(DEVICE_TYPE, vin).device;
          for (const { key, data } of events) {
            await gladys.publishSceneEvent(key, { device, ...data });
          }
        } catch (err) {
          logger.error(`Refresh of a vehicle failed: ${err.message}`);
          failure = err;
        }
      }
      if (failure) {
        // Not stamped: the next poll retries instead of waiting the interval.
        throw failure;
      }
      lastRefresh = Date.now();
    },

    /** `onPoll` dispatcher: refresh at the interval of the config. */
    async poll(gladys, config) {
      const due = config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
      if (lastRefresh !== null && Date.now() - lastRefresh < due) {
        return false;
      }
      await this.refresh(gladys, config);
      return true;
    },

    /** Run a command on the vehicle of a device, then re-read its status. */
    async command(gladys, config, externalId, command) {
      if (!COMMANDS.includes(command)) {
        throw new Error(`Unknown command: ${command}`);
      }
      const api = clientFor(config);
      if (vehicles.size === 0) {
        await this.scan(gladys, config);
      }
      const vin = vinOfDevice(gladys, externalId);
      if (!vin) {
        throw new Error('Unknown vehicle');
      }
      const method = command.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      await api[method](vin);
      logger.info(`Command ${command} sent`);
    },

    /** Command received from a writable feature of Gladys. */
    async setValue(gladys, config, device, feature, value) {
      const on = Number(value) === 1;
      const suffix = feature.external_id.slice(device.external_id.length + 1);
      if (suffix === FEATURE.CHARGING) {
        await this.command(
          gladys,
          config,
          device.external_id,
          on ? 'start_charging' : 'stop_charging',
        );
      } else if (suffix === FEATURE.CLIMATE) {
        await this.command(
          gladys,
          config,
          device.external_id,
          on ? 'start_climatisation' : 'stop_climatisation',
        );
      } else {
        throw new Error(`Feature ${suffix} is read-only`);
      }
      // The cloud takes a moment to apply the command: reflect the request now,
      // the next poll confirms or corrects it.
      await gladys.publishState(feature.external_id, on ? 1 : 0);
    },
  };
}

export const fleet = createFleet();
