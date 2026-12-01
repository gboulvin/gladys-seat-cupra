// -----------------------------------------------------------------------------
// Entry point of the SEAT / CUPRA integration: SDK wiring only. The handlers
// are registered BEFORE connect(); the work lives in src/.
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { fleet } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// --- Discovery: the vehicles of the account ----------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> listing the vehicles');
  await gladys.publishDiscoveredDevices(await fleet.scan(gladys, config));
});

// --- Command: charge and climatisation switches ------------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // Throwing makes the SDK send a success:false acknowledgement to Gladys.
  await fleet.setValue(gladys, config, device, feature, value);
});

// --- Polling: Gladys asks to refresh a device --------------------------------
gladys.onPoll(async () => {
  if (!(await fleet.poll(gladys, config))) {
    logger.debug('onPoll skipped (not due)');
  }
});

// --- Manifest action: button of the Configuration screen ---------------------
gladys.onAction('test_connection', async () => {
  try {
    const count = await fleet.testConnection(config);
    await gladys.setConnectionStatus(true);
    return {
      en: `Connection OK: ${count} vehicle(s) found.`,
      fr: `Connexion réussie : ${count} véhicule(s) trouvé(s).`,
      de: `Verbindung erfolgreich: ${count} Fahrzeug(e) gefunden.`,
      es: `Conexión correcta: ${count} vehículo(s) encontrado(s).`,
    };
  } catch (err) {
    logger.warn(`test_connection failed: ${err.message}`);
    return {
      en: `Connection failed: ${err.message}`,
      fr: `Échec de la connexion : ${err.message}`,
      de: `Verbindung fehlgeschlagen: ${err.message}`,
      es: `Error de conexión: ${err.message}`,
    };
  }
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, fleet }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, fleet }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config, fleet }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await connectToCloud();
});

// Report the application-level status shown in the Configuration screen:
// the container can be RUNNING while the account is not reachable.
async function connectToCloud() {
  try {
    await gladys.publishDiscoveredDevices(await fleet.scan(gladys, config));
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } catch (err) {
    logger.error(`Cloud connection failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, {
        en: `Cannot reach the vehicle cloud: ${err.message}`,
        fr: `Cloud des véhicules injoignable : ${err.message}`,
        de: `Fahrzeug-Cloud nicht erreichbar: ${err.message}`,
        es: `No se puede acceder a la nube del vehículo: ${err.message}`,
      })
      .catch(() => {});
  }
}

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
  } catch (err) {
    logger.error('Could not read the configuration', err);
  }
  await connectToCloud();
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the SEAT / CUPRA integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
