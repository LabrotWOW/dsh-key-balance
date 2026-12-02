# API Balance

A chip on the right side of the message composer shows the remaining funds of the DeepSeek API key already configured in this DSH profile.

## What it does

- Calls the official `GET https://api.deepseek.com/user/balance` endpoint **on the Host side** with the key stored by DSH credentials; the key never reaches the browser.
- Renders a compact `Balance: $12.45` chip before the submit action. The currency symbol is derived automatically (USD, CNY, EUR and others).
- Hover or focus expands a tooltip with total, granted and topped-up amounts, the last update time and whether funds are available.
- Refreshes at startup, every 60 seconds, and when the tab becomes visible again. Clicking the chip forces a refresh (at most once every 3 seconds).
- When a refresh fails, the last successful value stays on screen (dimmed). Without any successful value it shows `Balance: —`, never a fabricated zero.

## Requirements

- DSH 0.2.2-rc.5 or newer in the 0.2.x line.
- The active provider is the official DeepSeek API route (`deepseek-official`) with a base URL on `https://api.deepseek.com`.
- A configured API key, normally `DEEPSEEK_API_KEY`; a custom key variable is followed automatically.

## Security

- The key is resolved through the `credentials` service and sent only as `Authorization: Bearer` to the official origin; it is never returned to the Client, logged, or persisted by the plugin.
- Balances are requested only for the official `deepseek-official` route with base URL `https://api.deepseek.com`. Other providers and proxies show "unsupported"; the plugin never guesses foreign endpoints.
- No model is involved, so checking the balance costs no tokens.
- No telemetry, analytics, remote configuration or auto-update channel; the balance endpoint is the only network destination.

## States

| State | Display |
| --- | --- |
| Loading | `Balance: …` with a small spinner |
| Success | `Balance: $5.22` |
| Low funds (< 1 unit or unavailable) | warning color |
| Rejected key (401/403) | `Balance: no access` |
| No stored key | `Balance: not configured` |
| Non-official provider | `Balance: unsupported` |
| Rate limited (429) | `Balance: rate limited` |
| Network/timeout | `Balance: —` or the last value |
| Empty/malformed response | `Balance: error` |

## Limitations

- Official DeepSeek API only; the account route (`deepseek-account`) and third-party providers are not queried.
- If several currencies are reported, USD wins, otherwise the first available.
- The low-funds threshold is 1 unit of the balance currency.
- The tooltip is measured against the chip rectangle and rendered in the browser top layer (Popover API), so the docked composer cannot clip or cover it; without that API it falls back to a fixed overlay anchored to the chip.
- Balance and chat usage are separate requests; the chip warns but does not block sending.
