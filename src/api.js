// -----------------------------------------------------------------------------
// Client of the SEAT / CUPRA connected-services cloud (the one the My SEAT and
// My CUPRA apps use). It is the only file that knows the vendor protocol: it
// turns the raw answers into the flat, normalized status the rest of the code
// uses, and the commands into plain method calls.
//
// NOTE: the vendor publishes no official API. The endpoints and OAuth client
// ids below are those the mobile apps use, written from public knowledge of
// them and NOT verified against a live account: if the vendor changes them,
// this is the one file to adapt. `fetchImpl` is injectable so tests never
// touch the network.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'api' });

export const BRANDS = {
  cupra: {
    base: 'https://ola.prod.code.seat.vwgroup.io',
    clientId: '3c756d46-f1ba-4d78-9f9a-cff0d5292d51@apps_vw-dilab_com',
  },
  seat: {
    base: 'https://ola.prod.code.seat.vwgroup.io',
    clientId: '99a5b77d-bd88-4d53-b4e5-a539c60694a3@apps_vw-dilab_com',
  },
};

const TOKEN_URL = 'https://identity.vwgroup.io/oidc/v1/token';
const TIMEOUT_MS = 20_000;

// Read a value deep in an object that may lack any level.
const dig = (object, path) => path.split('.').reduce((node, key) => node?.[key], object);

const number = (value) => {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(parsed) ? parsed : null;
};

const CHARGING_STATES = ['charging', 'chargepurposereachedandconservation'];

/**
 * Normalize the raw "my car" answer of the cloud.
 * Unknown values stay `null`: a state is only published when known.
 */
export function normalizeStatus(raw = {}) {
  const chargingState = String(dig(raw, 'services.charging.status') ?? '').toLowerCase();
  const plugState = String(dig(raw, 'services.charging.plugStatus') ?? '').toLowerCase();
  const climateState = String(dig(raw, 'services.climatisation.status') ?? '').toLowerCase();
  const lock = String(dig(raw, 'access.doorLockStatus') ?? '').toLowerCase();
  const doors = Object.values(dig(raw, 'access.doors') ?? {});
  return {
    batteryLevel: number(dig(raw, 'engines.primary.levelPct')),
    rangeKm: number(dig(raw, 'engines.primary.rangeKm')),
    plugged: plugState ? plugState === 'connected' : null,
    charging: chargingState ? CHARGING_STATES.includes(chargingState) : null,
    chargeTargetPct: number(dig(raw, 'services.charging.targetPct')),
    climatisationOn: climateState ? ['heating', 'cooling', 'on'].includes(climateState) : null,
    indoorTemperature: number(dig(raw, 'services.climatisation.indoorTemperatureC')),
    odometerKm: number(dig(raw, 'measurements.mileageKm')),
    locked: lock ? lock === 'locked' : null,
    doorOpen:
      doors.length > 0 ? doors.some((state) => String(state).toLowerCase() === 'open') : null,
  };
}

function userIdOf(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub;
  } catch {
    throw new Error('The cloud returned an unreadable access token');
  }
}

/**
 * @param {{ brand?: string, username: string, password: string, fetchImpl?: typeof fetch }} options
 */
export function createApiClient({ brand = 'cupra', username, password, fetchImpl = fetch }) {
  const { base, clientId } = BRANDS[brand] ?? BRANDS.cupra;
  let token = null;

  async function send(url, init = {}) {
    const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    return response;
  }

  async function login() {
    // Never log the credentials nor the token.
    const response = await send(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: clientId,
        username,
        password,
        scope: 'openid profile vehicles',
      }),
    });
    if (!response.ok) {
      throw new Error(`Login refused by the cloud (HTTP ${response.status})`);
    }
    const body = await response.json();
    if (!body.access_token) {
      throw new Error('Login answer carries no access token');
    }
    token = body.access_token;
    logger.info('Logged in to the connected-services cloud');
  }

  // Authenticated call, logging in on first use and once more on a 401.
  async function call(path, { method = 'GET', body } = {}) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (!token) {
        await login();
      }
      const response = await send(`${base}${path.replace('{user}', userIdOf(token))}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (response.status === 401 && attempt === 0) {
        token = null;
        continue;
      }
      if (!response.ok) {
        throw new Error(
          `Cloud request ${method} ${path.split('/').slice(-2).join('/')} failed (HTTP ${response.status})`,
        );
      }
      return response.status === 204 ? {} : response.json().catch(() => ({}));
    }
    throw new Error('Cloud authentication failed');
  }

  const vehiclePath = (vin) => `/v5/users/{user}/vehicles/${encodeURIComponent(vin)}`;

  return {
    /** Check the credentials. */
    login,

    /** @returns {Promise<{ vin: string, name: string, model: string }[]>} */
    async listVehicles() {
      const answer = await call('/v2/users/{user}/garage/vehicles');
      return (answer.vehicles ?? []).map((vehicle) => ({
        vin: vehicle.vin,
        name: vehicle.vehicleNickname || vehicle.specifications?.model || vehicle.vin,
        model: vehicle.specifications?.model ?? '',
      }));
    },

    async getStatus(vin) {
      return normalizeStatus(await call(`${vehiclePath(vin)}/mycar`));
    },

    startCharging: (vin) => call(`${vehiclePath(vin)}/charging/requests/start`, { method: 'POST' }),
    stopCharging: (vin) => call(`${vehiclePath(vin)}/charging/requests/stop`, { method: 'POST' }),
    startClimatisation: (vin, targetTemperature = 21) =>
      call(`${vehiclePath(vin)}/climatisation/requests/start`, {
        method: 'POST',
        body: { targetTemperature, targetTemperatureUnit: 'celsius' },
      }),
    stopClimatisation: (vin) =>
      call(`${vehiclePath(vin)}/climatisation/requests/stop`, { method: 'POST' }),
  };
}
