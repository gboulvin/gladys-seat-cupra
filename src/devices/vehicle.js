// -----------------------------------------------------------------------------
// Device type: VEHICLE (one SEAT or CUPRA car, identified by its VIN).
//
// Pure functions: the device payload, the states derived from a normalized
// status (see src/api.js), and the scene events a status change implies. The
// cloud access and the polling live in src/devices/index.js.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES as CATEGORY,
  DEVICE_FEATURE_TYPES as TYPE,
  DEVICE_FEATURE_UNITS as UNIT,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'vehicle';

// Feature keys are forever (Gladys keys the history on them).
export const FEATURE = {
  BATTERY: 'battery-level',
  RANGE: 'range',
  PLUGGED: 'plugged',
  CHARGING: 'charging',
  CLIMATE: 'climatisation',
  INDOOR_TEMPERATURE: 'indoor-temperature',
  ODOMETER: 'odometer',
  LOCKED: 'locked',
  DOOR_OPENED: 'door-opened',
};

export const TRIGGERS = {
  CHARGING_FINISHED: 'charging_finished',
  LOW_BATTERY: 'low_battery',
  CHARGER_CONNECTED: 'charger_connected',
};

// status field -> feature key
const STATE_FIELDS = {
  batteryLevel: FEATURE.BATTERY,
  rangeKm: FEATURE.RANGE,
  plugged: FEATURE.PLUGGED,
  charging: FEATURE.CHARGING,
  climatisationOn: FEATURE.CLIMATE,
  indoorTemperature: FEATURE.INDOOR_TEMPERATURE,
  odometerKm: FEATURE.ODOMETER,
  locked: FEATURE.LOCKED,
  doorOpen: FEATURE.DOOR_OPENED,
};

const feature = (ids, key, name, category, type, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  min: 0,
  max: 1,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

export function buildDevice(gladys, vehicle) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicle.vin);
  const battery = CATEGORY.ELECTRICAL_VEHICLE_BATTERY;
  const charge = CATEGORY.ELECTRICAL_VEHICLE_CHARGE;
  const climate = CATEGORY.ELECTRICAL_VEHICLE_CLIMATE;
  const state = CATEGORY.ELECTRICAL_VEHICLE_STATE;
  return {
    name: vehicle.name,
    external_id: ids.device,
    // Gladys polls once a minute at most; the interval of the config is
    // applied by skipping polls (see createPoller).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      feature(
        ids,
        FEATURE.BATTERY,
        'Battery level',
        battery,
        TYPE.ELECTRICAL_VEHICLE_BATTERY.BATTERY_LEVEL,
        {
          unit: UNIT.PERCENT,
          max: 100,
        },
      ),
      feature(
        ids,
        FEATURE.RANGE,
        'Electric range',
        battery,
        TYPE.ELECTRICAL_VEHICLE_BATTERY.BATTERY_RANGE_ESTIMATE,
        {
          unit: UNIT.KM,
          max: 1000,
        },
      ),
      feature(
        ids,
        FEATURE.PLUGGED,
        'Charger connected',
        charge,
        TYPE.ELECTRICAL_VEHICLE_CHARGE.PLUGGED,
      ),
      feature(ids, FEATURE.CHARGING, 'Charging', charge, TYPE.ELECTRICAL_VEHICLE_CHARGE.CHARGE_ON, {
        read_only: false,
        has_feedback: true,
      }),
      feature(
        ids,
        FEATURE.CLIMATE,
        'Climatisation',
        climate,
        TYPE.ELECTRICAL_VEHICLE_CLIMATE.CLIMATE_ON,
        {
          read_only: false,
          has_feedback: true,
        },
      ),
      feature(
        ids,
        FEATURE.INDOOR_TEMPERATURE,
        'Indoor temperature',
        climate,
        TYPE.ELECTRICAL_VEHICLE_CLIMATE.INDOOR_TEMPERATURE,
        {
          unit: UNIT.CELSIUS,
          min: -40,
          max: 80,
        },
      ),
      feature(ids, FEATURE.ODOMETER, 'Odometer', state, TYPE.ELECTRICAL_VEHICLE_STATE.ODOMETER, {
        unit: UNIT.KM,
        max: 1_000_000,
      }),
      feature(
        ids,
        FEATURE.LOCKED,
        'Locked',
        CATEGORY.ELECTRICAL_VEHICLE_COMMAND,
        TYPE.ELECTRICAL_VEHICLE_COMMAND.LOCK,
      ),
      feature(
        ids,
        FEATURE.DOOR_OPENED,
        'Door open',
        state,
        TYPE.ELECTRICAL_VEHICLE_STATE.DOOR_OPENED,
      ),
    ],
  };
}

/** States to publish for a status: unknown values are left out. */
export function statesFromStatus(gladys, vin, status) {
  const ids = gladys.externalIds(DEVICE_TYPE, vin);
  return Object.entries(STATE_FIELDS)
    .filter(([field]) => status[field] !== null && status[field] !== undefined)
    .map(([field, key]) => ({
      device_feature_external_id: ids.feature(key),
      state: typeof status[field] === 'boolean' ? Number(status[field]) : status[field],
    }));
}

/**
 * Scene events implied by the change from `previous` to `status`, ONE per
 * transition (never per poll). Nothing on the first read: no transition is
 * known yet.
 */
export function eventsFromChange(previous, status, { lowBatteryThreshold }) {
  if (!previous) {
    return [];
  }
  const events = [];
  if (previous.charging === true && status.charging === false && status.plugged === true) {
    events.push({ key: TRIGGERS.CHARGING_FINISHED, data: { battery_level: status.batteryLevel } });
  }
  if (previous.plugged === false && status.plugged === true) {
    events.push({ key: TRIGGERS.CHARGER_CONNECTED, data: { battery_level: status.batteryLevel } });
  }
  if (
    status.batteryLevel !== null &&
    previous.batteryLevel !== null &&
    previous.batteryLevel > lowBatteryThreshold &&
    status.batteryLevel <= lowBatteryThreshold
  ) {
    events.push({ key: TRIGGERS.LOW_BATTERY, data: { battery_level: status.batteryLevel } });
  }
  return events;
}
