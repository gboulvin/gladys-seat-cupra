# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-01

### Added

- First version of the SEAT / CUPRA integration, created from the Gladys JavaScript template.
- Vehicles of a My SEAT / My CUPRA account found as Gladys devices: battery level, range, charger, charge and climatisation switches, indoor temperature, odometer, lock and door state.
- Scene triggers (charge finished, battery low, charger connected), scene actions (control a vehicle, refresh) and a "Vehicle status" dashboard widget.
- Documentation and manifest texts in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The demonstration devices, weather example and demo scene entries of the template.

### Fixed

- The `username` setting now uses the `string` field type, so the manifest passes the store admission checks.

[Unreleased]: https://github.com/gboulvin/gladys-seat-cupra/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-seat-cupra/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-seat-cupra/releases/tag/v1.1.0
