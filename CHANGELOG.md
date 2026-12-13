# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] — 2026-12-13

DSH 0.3 compatibility release.

### Changed

- Raised `engines.dsh` from the 0.2.x line to `^0.3.0-rc.1`, matching the running DSH 0.3.0-rc.1.
- Re-verified the plugin against DSH 0.3.0-rc.1: the `credentials`, `settings`, `connection.rpc`, `slots` and `locale` APIs used by the Host and Client halves are unchanged.

## [1.0.0] — 2026-12-02

First public release as `dsh-key-balance` (formerly developed locally as `dsh-api-balance`).

### Added

- Inline balance chip in the DSH composer (`conversation.input.right`), immediately before the Send action.
- Host-side `GET https://api.deepseek.com/user/balance` call using the DSH-managed API key, with no key material reaching the client.
- Breakdown tooltip with total, granted and topped-up amounts, last update time and fund availability.
- Loading, low-funds, rejected key, unconfigured key, unsupported provider, rate-limit, network and malformed-response states; last successful value is kept while a refresh fails.
- 60-second auto-refresh, refresh on tab focus, click-to-refresh with a 3-second floor, 10-second cache and request coalescing.
- English, Russian and Simplified Chinese interface strings, plugin metadata and detail pages.
- Light and dark theme support through DSH theme tokens only.
- Dependency-free test suite for Host states and Client rendering logic.

### Security

- Provider guard: requests only run for the official `deepseek-official` route with an origin of `https://api.deepseek.com`.
- Sanitized errors; no key fragments, headers or response bodies are logged or returned.
- No telemetry or secondary network destinations.

## [0.1.1] — 2026-12-01

- Internal preview: fixed tooltip placement against the chip rectangle and removed the duplicated `Баланс:` prefix.
- Verified against the live DeepSeek balance endpoint.

## [0.1.0] — 2026-12-01

- Internal preview: initial Host service, RPC channel and composer chip.
