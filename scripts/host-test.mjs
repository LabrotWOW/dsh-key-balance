// Host-side checks for dsh-key-balance with stubbed services and fetch.
// Verifies status mapping, currency selection, caching and that the API key
// never appears in a returned payload.
import assert from 'node:assert/strict';
import { queryBalance } from '../index.js';

const KEY = 'sk-test-secret-value';

function ctxWith({ provider = 'deepseek-official', baseURL = 'https://api.deepseek.com/anthropic', key = KEY, describeThrows = false, apiKeyEnv = 'DEEPSEEK_API_KEY' } = {}) {
  return {
    get(name) {
      if (name === 'settings') {
        return {
          describe() {
            if (describeThrows) throw new Error('settings unavailable');
            return [
              { ns: 'agent-default-model', value: { provider } },
              { ns: 'llm-deepseek', value: { apiKeyEnv, baseURL } },
            ];
          },
        };
      }
      if (name === 'credentials') {
        return { resolve: async () => (key === null ? undefined : { value: key, source: 'file' }) };
      }
      return undefined;
    },
  };
}

function stubFetch(handler) {
  const previous = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = previous; };
}

const results = [];
function record(name, value) {
  const text = JSON.stringify(value);
  assert.ok(!text.includes(KEY), `${name}: API key leaked into payload`);
  results.push({ name, status: value.status });
  return value;
}

// 1. OK, USD preferred over CNY order, numbers parsed.
{
  const restore = stubFetch(async (url, init) => {
    assert.equal(url, 'https://api.deepseek.com/user/balance');
    assert.equal(init.headers.Authorization, 'Bearer ' + KEY);
    return new Response(JSON.stringify({
      is_available: true,
      balance_infos: [
        { currency: 'CNY', total_balance: '7.77', granted_balance: '0.00', topped_up_balance: '7.77' },
        { currency: 'USD', total_balance: '5.22', granted_balance: '0.10', topped_up_balance: '5.12' },
      ],
    }), { status: 200 });
  });
  try {
    const value = record('ok', await queryBalance(ctxWith({ apiKeyEnv: 'TEST_OK' })));
    assert.equal(value.status, 'ok');
    assert.equal(value.currency, 'USD');
    assert.equal(value.totalBalance, 5.22);
    assert.equal(value.grantedBalance, 0.1);
    assert.equal(value.toppedUpBalance, 5.12);
    assert.equal(value.isAvailable, true);
    assert.ok(Number.isFinite(value.checkedAt));
  } finally { restore(); }
}

// 2. Cache: a second call inside the TTL does not hit fetch again.
{
  let calls = 0;
  const restore = stubFetch(async () => {
    calls += 1;
    return new Response(JSON.stringify({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '1.00' }] }), { status: 200 });
  });
  try {
    const ctx = ctxWith({ baseURL: 'https://api.deepseek.com', apiKeyEnv: 'TEST_CACHE' });
    await queryBalance(ctx);
    record('cached', await queryBalance(ctx));
    assert.equal(calls, 1);
  } finally { restore(); }
}

// 3. Rejected key -> auth.
{
  const restore = stubFetch(async () => new Response('{"error":"unauthorized"}', { status: 401 }));
  try { assert.equal(record('auth', await queryBalance(ctxWith({ apiKeyEnv: 'TEST_AUTH' }))).status, 'auth'); } finally { restore(); }
}

// 4. Missing key -> unconfigured, without any request.
{
  const restore = stubFetch(async () => { throw new Error('must not fetch'); });
  try {
    assert.equal(record('unconfigured', await queryBalance(ctxWith({ key: null, apiKeyEnv: 'TEST_NO_KEY' }))).status, 'unconfigured');
  } finally { restore(); }
}

// 5. Non-official provider -> unsupported, without any request.
{
  const restore = stubFetch(async () => { throw new Error('must not fetch'); });
  try {
    assert.equal(record('provider', await queryBalance(ctxWith({ provider: 'openrouter', apiKeyEnv: 'TEST_PROVIDER' }))).status, 'unsupported');
    assert.equal(record('origin', await queryBalance(ctxWith({ baseURL: 'https://proxy.example.com/v1', apiKeyEnv: 'TEST_ORIGIN' }))).status, 'unsupported');
  } finally { restore(); }
}

// 6. Rate limit and network errors.
{
  const restore = stubFetch(async () => new Response('{}', { status: 429 }));
  try { assert.equal(record('rate-limit', await queryBalance(ctxWith({ apiKeyEnv: 'TEST_429' }))).status, 'rate-limit'); } finally { restore(); }
  const restore2 = stubFetch(async () => { throw new TypeError('fetch failed'); });
  try { assert.equal(record('network', await queryBalance(ctxWith({ apiKeyEnv: 'TEST_NET' }))).status, 'network'); } finally { restore2(); }
}

// 7. Malformed payload -> error, never a fake 0.
{
  const restore = stubFetch(async () => new Response('{"is_available":true,"balance_infos":[]}', { status: 200 }));
  try { assert.equal(record('empty', await queryBalance(ctxWith({ apiKeyEnv: 'TEST_EMPTY' }))).status, 'error'); } finally { restore(); }
}

// 8. Settings unavailable -> unsupported (no guessing).
{
  assert.equal(record('no-settings', await queryBalance(ctxWith({ describeThrows: true }))).status, 'unsupported');
}

console.log('host tests passed:', results.map(r => `${r.name}=${r.status}`).join(', '));
