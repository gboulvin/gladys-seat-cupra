// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key` and
// registered by index.js with `gladys.onSceneAction`. `fields` arrive
// RESOLVED; the handler returns the declared scalar `outputs`. Throwing fails
// this action only. Scene TRIGGERS are fired by the fleet (src/devices).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

// Values of the `action` select of the `control_vehicle` scene action.
const CONTROL_COMMANDS = [
  'start_charging',
  'stop_charging',
  'start_climatisation',
  'stop_climatisation',
];

export const SCENE_ACTIONS = {
  async control_vehicle(gladys, { fields, config, fleet }) {
    if (!CONTROL_COMMANDS.includes(fields.action)) {
      throw new Error(`Unknown action: ${fields.action}`);
    }
    logger.info(`Scene action control_vehicle <- ${fields.action}`);
    await fleet.command(gladys, config, fields.vehicle, fields.action);
    return { sent: true };
  },

  async refresh_vehicles(gladys, { config, fleet }) {
    logger.info('Scene action refresh_vehicles');
    await fleet.refresh(gladys, config);
    return { vehicles: fleet.vehicles.size };
  },
};
