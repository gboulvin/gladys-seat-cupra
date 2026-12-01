# SEAT / CUPRA

Monitor and control your SEAT and CUPRA electric cars (Born, Tavascan) from Gladys, through the manufacturer cloud (internet connection required).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **SEAT / CUPRA** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and choose the brand (CUPRA or SEAT), then enter the e-mail and password of your My CUPRA / My SEAT account. The car must already be linked to that account in the app. Use **Test the connection** to check them. The refresh interval (5 minutes by default) and the low-battery threshold (20 % by default) are adjustable.

## Usage

Start a scan in the **Devices** tab: each vehicle of the account is found as one device, named after the car. Its features: battery level, electric range, charger connected, charging (switch), climatisation (switch), indoor temperature, odometer, locked, door open. Add the device to your dashboards and scenes like any other.

## Scenes and dashboards

**Triggers**: _Charge finished_, _Battery low_, _Charger connected_, each with a vehicle filter and the battery level as a scene variable. **Actions**: _Control a vehicle_ (start/stop charging or climatisation) and _Refresh the vehicles_. **Widget**: _Vehicle status_ shows the battery, range, charger, charge and doors of the chosen vehicle, with start/stop charge buttons.

## Limits

The manufacturer publishes no official API: the integration uses the same cloud as the mobile apps, which can change without notice. Locking and unlocking are not offered. Your password is stored by Gladys and only sent to the manufacturer.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-seat-cupra/issues).
