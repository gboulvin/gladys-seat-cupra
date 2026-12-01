// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest and delivered by the SDK. This module
// provides the defaults and normalizes the received object.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  brand: 'cupra', // 'cupra' | 'seat'
  username: '',
  password: '',
  // Seconds between two reads of the cloud. The cloud is polled gently: it
  // rate-limits accounts, and the vehicle itself only reports now and then.
  poll_frequency: 300,
  // The `low_battery` scene trigger fires when the battery falls to this %.
  low_battery_threshold: 20,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    brand: raw.brand === 'seat' ? 'seat' : DEFAULT_CONFIG.brand,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    // Config may arrive as strings from a form.
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
    low_battery_threshold: Number(
      raw.low_battery_threshold ?? DEFAULT_CONFIG.low_battery_threshold,
    ),
  };
}
