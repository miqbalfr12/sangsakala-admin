# Changelog

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.64.3] - 2026-11-07
### Changed
- feat(settings): add event lock draft control and bypass token generator

## [2.64.2] - 2026-11-06
### Changed
- feat(target-face): add BANDULAN to keypad, column, and shootoff options

## [2.64.1] - 2026-11-06
### Changed
- feat(settings): add poster image setting, upload buttons, and on-demand web sync

## [2.64.0] - 2026-11-06
### Changed
- feat(settings): integrate EventWebSettingsCard and CategoryFormModal

## [2.63.6] - 2026-10-31
### Changed
- fix(settings): resolve viewer logos and sponsors preview across domains

## [2.63.5] - 2026-10-31
### Changed
- feat(settings): add ViewerHeaderSettingsCard, update arch specs, remove reset-aduan, move force-logout to users

## [2.63.4] - 2026-10-31
### Changed
- feat(cert): split eventDate and eventLocation in cert settings and print view

## [2.63.3] - 2026-10-31
### Changed
- fix(cert): align certificate layout with participant dashboard

## [2.63.2] - 2026-10-31
### Changed
- feat(print): add full-event sync button and continuous numbering support

## [2.63.1] - 2026-10-31
### Changed
- fix(pwa): tactical pwa install banner with chamfer and light dark theme

## [2.63.0] - 2026-10-30
### Changed
- feat: add progressive web app

## [2.62.10] - 2026-10-30
### Changed
- fix: remove layout margin wrapper on login and remove amber dot indicator

## [2.62.9] - 2026-10-30
### Changed
- feat: redesign tactical login page with physical keyboard listener and 4-6 digit support

## [2.62.8] - 2026-10-30
### Changed
- feat: add ChunkErrorListener for zero-downtime deployment resilience

## [2.62.7] - 2026-10-21
### Changed
- fix(validation): explicit eventSlug tagging on score validation

## [2.62.6] - 2026-10-21
### Changed
- refactor: dekomposisi monolit participants, queue, recap, dan print

## [2.62.5] - 2026-10-21
### Changed
- refactor(category-sheet): modularize toolbar, table, and score validation modals

## [2.62.4] - 2026-10-21
### Changed
- chore: purge legacy dead code and gas dual-write artifacts

## [2.62.3] - 2026-10-21
### Changed
- feat(queue): adaptive target face scoring and tie breaker columns

## [2.62.2] - 2026-10-21
### Changed
- feat(sec): authenticated socket events with admin token

## [2.62.1] - 2026-10-21
### Security
- build(deps): upgrade Next.js to 16.4.2 & React 19.3.1
- patch CVE RCE Image Optimization SVG (CVE-2026-96889) and use cache typed arrays (GHSA-673q-mjm6-r5xr)
- patch DoS Server Actions CPU exhaustion (GHSA-p3m5-59mp-jv5r)

## [2.62.0] - 2026-10-17
### Changed
- feat: multi-target scoring, aduan validation, and bracket re-seed

## [2.61.6] - 2026-10-17
### Changed
- feat(broadcast): integrate BroadcastConfirmModal with saved broadcast config

## [2.61.5] - 2026-10-16
### Changed
- fix(print,queue): filter babak aduan, format gbt 14-5a, blank qr kosong, aduan stage queue

## [2.61.4] - 2026-10-16
### Changed
- fix(gbt): remove global bagan selector and use per-category database quota

## [2.61.3] - 2026-10-16
### Changed
- feat(gbt): bagan aduan preset selector 2-32 dan dynamic headers

## [2.61.2] - 2026-10-16
### Changed
- feat(gbt): preset kuota 2, 4, 8 dan display akurat atlet terjadwal di denah

## [2.61.1] - 2026-10-16
### Changed
- feat(queue): auto-sync modal validasi skor dan antrean saat update scorecard

## [2.61.0] - 2026-10-16
### Changed
- feat(category-sheet): add interactive aduan rambahans and score validation modal

## [2.60.0] - 2026-10-16
### Changed
- feat(queue,category-sheet): add scorecard matrix validation modal to category-sheet and runner queue

## [2.59.4] - 2026-10-16
### Changed
- fix(queue): resolve idPeserta to real uniqueId or participantId in score validation

## [2.59.3] - 2026-10-16
### Changed
- fix(admin): default new order on manual participant and isolate event orders

## [2.59.2] - 2026-10-15
### Changed
- fix(participants): sync target event slug to orders-summary and participant creation

## [2.59.1] - 2026-10-15
### Changed
- feat(participants): tambah tombol dashboard peserta dan kolektif di kolom aksi

## [2.59.0] - 2026-10-15
### Changed
- feat(bracket): dukungan bagan 2 final langsung dan bagan 32

## [2.58.0] - 2026-10-13
### Changed
- feat(removebg): halaman manajemen Foto Cutout di admin panel + menu sidebar

## [2.57.9] - 2026-10-05
### Changed
- feat(activity): filter dan formatter audit log klub, tahapan, dan pengaturan

## [2.57.8] - 2026-10-04
### Changed
- feat(ui): responsive mobile drawer navigation and touch-friendly gbt layout

## [2.57.7] - 2026-10-04
### Changed
- fix(gbt): consistent putra-putri colors in minimap and wave categories

## [2.57.6] - 2026-10-04
### Changed
- fix(gbt): dynamic minimap capacity, free quota input, and layout babak

## [2.57.5] - 2026-10-04
### Changed
- feat(gbt): set option value and fallback to Akumulasi Total Skor

## [2.57.4] - 2026-10-04
### Changed
- fix(gbt,bracket): restrict aduan scoring to Akumulasi Total Skor (Cumulative Score)

## [2.57.3] - 2026-10-04
### Changed
- feat(gbt,print): direct stage toggles and dynamic certificate configuration modal

## [2.57.2] - 2026-10-04
### Changed
- feat(queue): admin score validation with interactive keypad and runner queue search

## [2.57.1] - 2026-10-04
### Changed
- fix(security): fail-closed middleware on verify API timeout

## [2.57.0] - 2026-10-02
### Changed
- feat(admin): add manual payment verification for KTA

## [2.56.1] - 2026-10-02
### Changed
- fix(ui): dynamic semver versioning from package.json

## [2.56.0] - 2026-10-02
### Changed
- feat(ui): implement kta club dropdown and admin club management

## [2.55.40] - 2026-10-01
### Added
- Initial production release of Sangsakala Admin Dashboard Gen-2.
- Built on Next.js 16 and Tailwind CSS v4 with tactical cyber command center UI.
- JWT and Master PIN security layer for administrative and panitia operations.
- G-BT (Gelanggang & Bantalan) visual field manager for live tournament target allocation.
- Document Print Center (Pusat Cetak Dokumen) for official scoring sheets, ID cards/etiket, and certificates.
- Real-time queue and scorecard data entry with Redis locking and queue photo preview modal.
- 1v1 automated elimination bracket generator with interactive live stage toggle controls.
- Participant management with inline editing, No. KTA support, and DOKU checkout popup integration.
- Category Sheet Excel and CSV export with No. KTA column and canonical category ordering.
- Active tournament event switcher in navbar and settings module for multi-event operations.
- Certificate configuration manager with release controller, HD background upload, and dual QR verification.
- Version badge `v2.0.0` integrated into admin sidebar navigation.

### Fixed & Refactored
- Complete elimination of Google Apps Script and Google Sheets dependencies (PostgreSQL 16 SSOT).
- Fixed ERR_TOO_MANY_REDIRECTS and enhanced participant payment status badges.
- Balanced dual QR sizes and reduced print margins to standard 10mm for ID card sleeves.
- Enforced strict multi-event isolation across queue, participant, and ranking controllers.
- Auto-save uploaded certificate background images with interactive bottom save bar.
