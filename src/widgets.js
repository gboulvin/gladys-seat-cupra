// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`): the essentials of one vehicle.
// Live tiles follow the published states; the computed rows come from the last
// status the fleet read. Declarative content only (no HTML), see the SDK.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/vehicle.js';

const logger = createLogger({ name: 'widgets' });

export const VEHICLE_STATUS_WIDGET = 'vehicle_status';

const ACTIONS = { START_CHARGING: 'start_charging', STOP_CHARGING: 'stop_charging' };

const yesNo = (value, yes, no, yesColor = WIDGET_COLORS.SUCCESS) =>
  value === null || value === undefined
    ? {
        value: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
        color: WIDGET_COLORS.NEUTRAL,
      }
    : value
      ? { value: yes, color: yesColor }
      : { value: no, color: WIDGET_COLORS.NEUTRAL };

const TEXT = {
  plugged: {
    en: 'Charger connected',
    fr: 'Chargeur branché',
    de: 'Ladekabel verbunden',
    es: 'Cargador conectado',
  },
  notPlugged: { en: 'Not connected', fr: 'Débranché', de: 'Nicht verbunden', es: 'Desconectado' },
  charging: { en: 'Charging', fr: 'En charge', de: 'Lädt', es: 'Cargando' },
  notCharging: { en: 'Not charging', fr: 'Pas en charge', de: 'Lädt nicht', es: 'Sin cargar' },
  locked: { en: 'Locked', fr: 'Verrouillé', de: 'Verriegelt', es: 'Bloqueado' },
  unlocked: { en: 'Unlocked', fr: 'Déverrouillé', de: 'Entriegelt', es: 'Desbloqueado' },
};

export const WIDGETS = {
  [VEHICLE_STATUS_WIDGET]: {
    async get(gladys, { settings, fleet }) {
      logger.debug(`onWidgetGet <- ${VEHICLE_STATUS_WIDGET}`);
      const device = settings?.vehicle;
      if (!device) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'Pick a vehicle in the widget settings.',
                fr: 'Choisissez un véhicule dans les réglages du widget.',
                de: 'Wählen Sie ein Fahrzeug in den Widget-Einstellungen.',
                es: 'Elija un vehículo en los ajustes del widget.',
              },
            },
          ],
        };
      }
      const status = fleet.statusOfDevice(gladys, device) ?? {};
      const tile = (key, label, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: `${device}:${key}`,
      });
      return {
        ttl_seconds: 300,
        components: [
          tile(
            FEATURE.BATTERY,
            { en: 'Battery', fr: 'Batterie', de: 'Batterie', es: 'Batería' },
            'battery',
          ),
          tile(
            FEATURE.RANGE,
            { en: 'Range', fr: 'Autonomie', de: 'Reichweite', es: 'Autonomía' },
            'navigation',
          ),
          {
            type: 'status',
            items: [
              {
                label: { en: 'Charger', fr: 'Chargeur', de: 'Ladekabel', es: 'Cargador' },
                icon: 'plug',
                ...yesNo(status.plugged, TEXT.plugged, TEXT.notPlugged),
              },
              {
                label: { en: 'Charge', fr: 'Charge', de: 'Ladevorgang', es: 'Carga' },
                icon: 'zap',
                ...yesNo(status.charging, TEXT.charging, TEXT.notCharging, WIDGET_COLORS.INFO),
              },
              {
                label: { en: 'Doors', fr: 'Portes', de: 'Türen', es: 'Puertas' },
                icon: 'lock',
                ...yesNo(status.locked, TEXT.locked, TEXT.unlocked),
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Start charging',
              fr: 'Lancer la charge',
              de: 'Laden starten',
              es: 'Iniciar carga',
            },
            icon: 'play',
            style: 'primary',
            action: { key: ACTIONS.START_CHARGING, params: { device } },
          },
          {
            type: 'button',
            label: {
              en: 'Stop charging',
              fr: 'Arrêter la charge',
              de: 'Laden stoppen',
              es: 'Detener carga',
            },
            icon: 'square',
            style: 'secondary',
            action: { key: ACTIONS.STOP_CHARGING, params: { device } },
          },
        ],
      };
    },

    async action(gladys, { actionKey, params, config, fleet }) {
      logger.info(`onWidgetAction <- ${VEHICLE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.START_CHARGING && actionKey !== ACTIONS.STOP_CHARGING) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await fleet.command(gladys, config, params.device, actionKey);
      return actionKey === ACTIONS.START_CHARGING
        ? {
            en: 'Charge requested.',
            fr: 'Charge demandée.',
            de: 'Laden angefordert.',
            es: 'Carga solicitada.',
          }
        : {
            en: 'Charge stop requested.',
            fr: 'Arrêt de la charge demandé.',
            de: 'Ladestopp angefordert.',
            es: 'Parada de carga solicitada.',
          };
    },
  },
};

/** Nudge the core to re-pull every widget now instead of at the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
