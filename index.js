/**
 * Host half of the API-balance bundle.
 *
 * Reads the API key that the running profile already stores for the DeepSeek
 * API-key provider through the credentials service, asks the official balance
 * endpoint on the application side, and exposes the sanitized result to the
 * Client through the Connection private RPC channel. The key never leaves this
 * process: it is not returned, logged, persisted, or requested from the user.
 *
 * @module dsh-key-balance
 */

/** Private channel prefix registered with the Host transport. */
export const RPC_CHANNEL = '/dsh-key-balance';

/** The only endpoint this indicator ever asks for a balance: the official DeepSeek API. */
const OFFICIAL_ORIGIN = 'https://api.deepseek.com';
const BALANCE_PATH = '/user/balance';
const DEFAULT_API_KEY_ENV = 'DEEPSEEK_API_KEY';
const DEFAULT_BASE_URL = 'https://api.deepseek.com/anthropic';
const REQUEST_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 10_000;
/** A click may bypass the cache, but never more often than this (protects the account from accidental hammering). */
const FORCE_MIN_INTERVAL_MS = 3000;
const MAX_MESSAGE_LENGTH = 300;

const now = () => Date.now();

/** Strip anything long or secret-looking before a message can reach a Client or a log. */
function safeText(value, fallback) {
  if (value === undefined || value === null) return fallback;
  const text = String(value).replace(/\s+/g, ' ').trim().slice(0, MAX_MESSAGE_LENGTH);
  return text === '' ? fallback : text;
}

/** The response envelope of the Connection RPC transport. */
function ok(value) {
  return { ok: true, value };
}

function fail(code, message) {
  return { ok: false, error: { code, message: safeText(message, code), details: {} } };
}

/**
 * Read the provider route and API-key settings that the running profile
 * currently uses. Every read is optional: a missing service or an entry
 * without a form simply leaves the default in place.
 */
function readProviderContext(ctx) {
  const context = { provider: undefined, apiKeyEnv: DEFAULT_API_KEY_ENV, baseURL: DEFAULT_BASE_URL, settingsAvailable: false };
  let settings;
  try {
    settings = ctx.get?.('settings');
  } catch {
    settings = undefined;
  }
  if (!settings || typeof settings.describe !== 'function') return context;
  let descriptors;
  try {
    descriptors = settings.describe({ redactSecrets: true });
  } catch {
    return context;
  }
  if (!Array.isArray(descriptors)) return context;
  context.settingsAvailable = true;
  for (const descriptor of descriptors) {
    const ns = descriptor?.ns;
    const value = descriptor?.value;
    if (ns === 'agent-default-model' && value && typeof value.provider === 'string' && value.provider !== '') {
      context.provider = value.provider;
    }
    if (ns === 'llm-deepseek' && value && typeof value === 'object') {
      if (typeof value.apiKeyEnv === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(value.apiKeyEnv)) context.apiKeyEnv = value.apiKeyEnv;
      if (typeof value.baseURL === 'string' && value.baseURL !== '') context.baseURL = value.baseURL;
    }
  }
  return context;
}

/** Origin of the configured adapter base URL, or undefined when it is not a URL. */
function originOf(baseURL) {
  try {
    return new URL(baseURL).origin;
  } catch {
    return undefined;
  }
}

/** Currency picked from the payload: USD is preferred when the account reports several. */
function pickBalanceInfo(balanceInfos) {
  if (!Array.isArray(balanceInfos) || balanceInfos.length === 0) return undefined;
  const finite = balanceInfos.filter(info => info && typeof info.currency === 'string' && Number.isFinite(Number(info.total_balance)));
  if (finite.length === 0) return undefined;
  const usd = finite.find(info => info.currency.toUpperCase() === 'USD');
  return usd ?? finite[0];
}

function balancePayload(info, raw) {
  return {
    status: 'ok',
    currency: info.currency.toUpperCase(),
    totalBalance: Number(info.total_balance),
    grantedBalance: Number.isFinite(Number(info.granted_balance)) ? Number(info.granted_balance) : 0,
    toppedUpBalance: Number.isFinite(Number(info.topped_up_balance)) ? Number(info.topped_up_balance) : 0,
    isAvailable: raw?.is_available !== false,
    checkedAt: now(),
  };
}

let cache = { key: undefined, at: 0, payload: undefined };
let lastUpstreamAt = 0;
let inflight = undefined;

/**
 * Fetch the official balance with the configured key.
 * The key is resolved per call (never cached beyond the request), is sent only
 * in the Authorization header to the official origin, and is never logged.
 */
async function requestBalance(ctx) {
  const context = readProviderContext(ctx);

  if (context.provider === undefined) {
    return {
      status: 'unsupported',
      provider: 'unknown',
      message: context.settingsAvailable
        ? 'The active provider could not be determined, so no endpoint is queried.'
        : 'Provider settings are unavailable, so no endpoint is queried.',
      checkedAt: now(),
    };
  }
  if (context.provider !== 'deepseek-official') {
    return {
      status: 'unsupported',
      provider: context.provider,
      message: `Provider "${context.provider}" is not the official API-key route; no balance endpoint is assumed for it.`,
      checkedAt: now(),
    };
  }
  const origin = originOf(context.baseURL);
  if (origin !== OFFICIAL_ORIGIN) {
    return {
      status: 'unsupported',
      provider: context.provider,
      message: 'The configured adapter base URL is not the official DeepSeek origin; no balance endpoint is assumed for it.',
      checkedAt: now(),
    };
  }

  let credentials;
  try {
    credentials = ctx.get?.('credentials');
  } catch {
    credentials = undefined;
  }
  if (!credentials || typeof credentials.resolve !== 'function') {
    return { status: 'unconfigured', provider: context.provider, message: 'The credentials service is unavailable.', checkedAt: now() };
  }
  let resolved;
  try {
    resolved = await credentials.resolve(context.apiKeyEnv);
  } catch {
    resolved = undefined;
  }
  const apiKey = typeof resolved?.value === 'string' ? resolved.value.trim() : '';
  if (apiKey === '') {
    return {
      status: 'unconfigured',
      provider: context.provider,
      message: `No ${context.apiKeyEnv} is configured for the DeepSeek API-key provider.`,
      checkedAt: now(),
    };
  }

  const cacheKey = `${context.apiKeyEnv}|${origin}`;

  let controller;
  let timer;
  try {
    controller = new AbortController();
    timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const response = await fetch(origin + BALANCE_PATH, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: controller.signal,
      redirect: 'error',
    });
    lastUpstreamAt = now();
    const text = await response.text();
    if (response.status === 401 || response.status === 403) {
      return { status: 'auth', provider: context.provider, httpStatus: response.status, message: 'The API key was rejected.', checkedAt: now() };
    }
    if (response.status === 429) {
      return { status: 'rate-limit', provider: context.provider, httpStatus: response.status, message: 'The balance endpoint is rate limited.', checkedAt: now() };
    }
    if (response.status >= 500) {
      return { status: 'network', provider: context.provider, httpStatus: response.status, message: 'The balance endpoint is unavailable.', checkedAt: now() };
    }
    if (!response.ok) {
      return { status: 'error', provider: context.provider, httpStatus: response.status, message: 'The balance endpoint refused the request.', checkedAt: now() };
    }
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      return { status: 'error', provider: context.provider, message: 'The balance response was not JSON.', checkedAt: now() };
    }
    const info = pickBalanceInfo(raw?.balance_infos);
    if (!info) {
      return { status: 'error', provider: context.provider, message: 'The balance response contained no usable amount.', checkedAt: now() };
    }
    const payload = balancePayload(info, raw);
    cache = { key: cacheKey, at: now(), payload };
    return payload;
  } catch (error) {
    const aborted = error?.name === 'AbortError';
    return {
      status: 'network',
      provider: context.provider,
      message: aborted ? 'The balance request timed out.' : 'The balance request failed before a response arrived.',
      checkedAt: now(),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Compose a response, sharing one upstream request across concurrent callers.
 * A failed network attempt is kept as a value; the transport contract is
 * never violated by a throw.
 */
export async function queryBalance(ctx, options = {}) {
  try {
    const context = readProviderContext(ctx);
    if (context.provider === undefined || context.provider !== 'deepseek-official' || originOf(context.baseURL) !== OFFICIAL_ORIGIN) {
      return requestBalance(ctx);
    }
    const cacheKey = `${context.apiKeyEnv}|${originOf(context.baseURL)}`;
    const cached = cache.key === cacheKey && cache.payload !== undefined && now() - cache.at < CACHE_TTL_MS
      ? cache.payload
      : undefined;
    if (cached && options.force !== true) return cached;
    if (cached && options.force === true && now() - lastUpstreamAt < FORCE_MIN_INTERVAL_MS) return cached;
    if (inflight) return inflight;
    inflight = requestBalance(ctx).finally(() => {
      inflight = undefined;
    });
    return await inflight;
  } catch (error) {
    return { status: 'error', message: safeText(error instanceof Error ? error.message : error, 'The balance check failed.'), checkedAt: now() };
  }
}

/** Channel handler: `balance` returns the sanitized snapshot; anything else is a protocol error. */
function createHandler(ctx) {
  return async (endpoint, rawPayload) => {
    if (endpoint !== 'balance') return fail('not-found', `unknown endpoint: ${String(endpoint)}`);
    const force = rawPayload !== null && typeof rawPayload === 'object' && rawPayload.force === true;
    return ok(await queryBalance(ctx, { force }));
  };
}

/** Mount the private channel; without the Host transport the plugin simply does nothing. */
export function apply(ctx) {
  ctx.inject(['connection', 'webServer'], (connectionCtx) => {
    connectionCtx.effect(() => {
      try {
        // cordis 4.1 checks a service property read against the defining plugin's
        // inject list; define `webServer` on a derived context so the `rpc`
        // getter can capture it (same route, same auth, no private API).
        const owner = connectionCtx.extend({ webServer: connectionCtx.get('webServer') });
        return owner.connection.rpc.handle(RPC_CHANNEL, createHandler(ctx));
      } catch (error) {
        console.warn('[dsh-key-balance] RPC channel was not mounted: ' + safeText(error instanceof Error ? error.message : error, 'unknown error'));
        return () => {};
      }
    }, 'dsh-key-balance: RPC channel');
  });
}
