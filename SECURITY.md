# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |
| 0.x | No (internal previews) |

## Reporting a vulnerability

Please do not open a public issue for a vulnerability. Use GitHub's private vulnerability reporting on the repository (Security → Report a vulnerability) or contact the maintainers listed in `package.json`. Include the plugin version, DSH version, operating system, reproduction steps and the impact you expect. You will receive an acknowledgement within a few days. Please give us a reasonable window to release a fix before publishing details.

## What the plugin can access

The plugin is a DSH bundle and therefore runs with the same trust as DSH itself:

- **Host half (`index.js`)** runs inside the DSH Host. It reads the active provider configuration through the public `settings` service and resolves the configured API key through the public `credentials` service. It calls exactly one network endpoint: `https://api.deepseek.com/user/balance`.
- **Client half (`client.js`)** runs in the DSH web interface. It registers a slot, renders the chip and tooltip, and calls the Host over the private connection channel. It never receives the key, request headers or the raw API response.

The plugin does not ship native code, install scripts, background daemons or auto-update logic. It has no runtime dependencies.

## Key handling

- The key is resolved per request as `ctx.credentials.resolve(apiKeyEnv)`; `apiKeyEnv` comes from the active `deepseek-official` provider configuration and defaults to `DEEPSEEK_API_KEY`.
- The key is used only in the `Authorization: Bearer` header of the balance request. It is never returned to the client, written to disk, logged, included in errors, or stored in module state beyond the lifetime of a single request.
- The plugin does not ask the user to enter the key again and does not keep its own copy of the credential store.
- Error paths return fixed, sanitized codes and human-readable messages. Raw response bodies and header values are discarded.

## Network behavior

- The first request happens after the plugin starts; then one request per 60 seconds, one on tab focus and one per user click (rate-limited to one per 3 seconds). There is no per-keystroke or per-message request.
- The request is made only when all of the following hold: the active provider is `deepseek-official`, the configured key variable resolves to a credential, and the base URL origin is exactly `https://api.deepseek.com`. Otherwise the chip shows a specific non-error state and no request is made.
- There is no telemetry, analytics, crash reporting, remote configuration or update check. The only destination is the official DeepSeek balance endpoint over HTTPS.
- An 8-second timeout and request coalescing limit resource use; a 10-second cache prevents redundant calls.

## Client ↔ Host channel

- The client uses the private channel name `/dsh-key-balance` over DSH's authenticated browser connection. The handler exposes only `balance`; any other endpoint returns an ordinary `unknown_endpoint` error.
- The response is a plain JSON projection: status, currency, three decimal strings, availability and a timestamp. There is no arbitrary method dispatch, file access, shell execution or dynamic code evaluation.
- The chip does not use DOM selectors to reach application internals; it renders into the public `conversation.input.right` slot.

## Known limitations

- Like any DSH plugin, a compromised or malicious DSH installation, Host process or browser session can read what that process can read. This plugin reduces exposure, it does not sandbox DSH itself.
- The balance endpoint is official but not a public SLA; a DeepSeek-side change can affect the plugin. Failures are reported honestly and never replaced with a fabricated number.
- Third-party providers and proxies are intentionally unsupported. Adding support for another provider requires an explicit, reviewed endpoint decision; it is never automatic.

## Out of scope

- Vulnerabilities in DSH, DeepSeek's API or the user's operating system.
- Attacks that require an already compromised Host process, administrator access or a modified plugin build.
- Social-engineering scenarios that hand the key to another party.
