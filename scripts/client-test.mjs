// Client-half checks without a browser: loads client.js with a stub Module
// Loader, registers it against a stub Client context, and asserts the state
// table, currency formatting and slot wiring.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8');

let spec;
const styleNodes = [];
const sandbox = {
  window: { __ModuleLoader__: { load: value => { spec = value; } } },
  document: {
    hidden: false,
    visibilityState: 'visible',
    head: { append: node => { styleNodes.push(node); } },
    createElement: tag => ({ tag, id: '', textContent: '', remove() { this.removed = true; } }),
    addEventListener() {},
    removeEventListener() {},
  },
  setInterval: () => 0,
  clearInterval() {},
  console,
  setTimeout,
  clearTimeout,
};
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: 'client.js' });

assert.ok(spec, 'Module Loader entry was not registered');
assert.equal(spec.id, 'dsh-key-balance');

const React = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
  useEffect() {},
  useCallback: fn => fn,
  useRef: value => ({ current: value }),
};
const moduleExports = spec.factory(name => {
  assert.equal(name, 'react');
  return React;
});

assert.equal(moduleExports.name, 'dsh-key-balance');
assert.deepEqual(Array.from(moduleExports.inject), ['slots', 'locale']);

// Stub Client context + apply, mirroring the Harness contract.
let registered;
let dictionaries;
const ctx = {
  effect(fn) { const dispose = fn(); return dispose; },
  locale: {
    register(ns, dicts) { dictionaries = { ns, dicts }; return () => {}; },
    bind() { return key => key; },
    getSnapshot() { return { active: 'ru' }; },
    subscribe() { return () => {}; },
  },
  slots: {
    inject(name, fn) { assert.equal(name, 'conversation.input.right'); fn(); },
    register(options, Component) { registered = { options, Component }; return () => {}; },
  },
};
moduleExports.apply(ctx);

assert.equal(styleNodes.length, 1, 'plugin style was not installed');
assert.equal(styleNodes[0].id, 'dsh-key-balance-style');
assert.equal(dictionaries.ns, 'dsh-key-balance');
assert.ok(dictionaries.dicts.ru && dictionaries.dicts.en && dictionaries.dicts.zh, 'locale dictionaries missing');
assert.equal(registered.options.name, 'conversation.input.right');
assert.equal(registered.options.id, 'dsh-key-balance');
assert.equal(typeof registered.Component, 'function');

// Use the real Russian dictionary through the pure view model.
const ru = dictionaries.dicts.ru;
const t = (key, params = {}) => String(ru[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''));
const view = (overrides) => moduleExports.composeView({ data: null, kind: null, firstLoad: false, refreshing: false, t, locale: 'ru', ...overrides });

const loaded = view({ data: { currency: 'USD', totalBalance: 5.22, grantedBalance: 0.1, toppedUpBalance: 5.12, isAvailable: true, checkedAt: 0 } });
assert.equal(loaded.display, 'Баланс: $5.22');
assert.deepEqual(Array.from(loaded.rows, row => row[1]), ['$5.22', '$0.10', '$5.12', loaded.rows[3][1], 'да']);
assert.ok(loaded.chipClass.includes('dsh-key-balance__chip'));
assert.equal(loaded.stale, false);
assert.equal(loaded.low, false);

assert.equal(view({ firstLoad: true }).display, 'Баланс: …');
assert.equal(view({ firstLoad: true }).showSpinner, true);
assert.equal(view({ kind: 'network' }).display, 'Баланс: —');
assert.equal(view({ kind: 'network' }).note, null);
assert.ok(!view({ kind: 'network' }).chipClass.includes('is-error'));
assert.equal(view({ kind: 'auth' }).display, 'Баланс: нет доступа');
assert.ok(view({ kind: 'auth' }).chipClass.includes('is-error'));
assert.equal(view({ kind: 'unconfigured' }).display, 'Баланс: не настроен');
assert.equal(view({ kind: 'unsupported' }).display, 'Баланс: не поддерживается');
assert.equal(view({ kind: 'rate-limit' }).display, 'Баланс: лимит запросов');
assert.equal(view({ kind: 'no-transport' }).display, 'Баланс: —');

// Last successful value survives a network failure.
const stale = view({ kind: 'network', data: loadedRows() });
assert.equal(stale.display, 'Баланс: $5.22');
assert.equal(stale.stale, true);
assert.ok(stale.chipClass.includes('is-warn') && stale.chipClass.includes('is-stale'));
assert.deepEqual(stale.note, ru.stale);

// Low funds and unsupported markers.
const low = view({ data: { currency: 'CNY', totalBalance: 0.5, grantedBalance: 0, toppedUpBalance: 0.5, isAvailable: true, checkedAt: 0 } });
assert.equal(low.display, 'Баланс: ¥0.50');
assert.equal(low.low, true);
assert.ok(low.chipClass.includes('is-warn'));
assert.ok(low.note.includes('¥1.00'));

const unavailable = view({ data: { currency: 'EUR', totalBalance: 2, grantedBalance: 0, toppedUpBalance: 2, isAvailable: false, checkedAt: 0 } });
assert.ok(unavailable.chipClass.includes('is-warn'));
assert.equal(unavailable.rows[4][1], 'нет');

assert.equal(moduleExports.money('USD', 12.456), '$12.46');
assert.equal(moduleExports.money('CNY', 3), '¥3.00');
assert.equal(moduleExports.money('CHF', 1), 'CHF 1.00');
assert.equal(moduleExports.money('USD', Number.NaN), '$—');

function loadedRows() {
  return { currency: 'USD', totalBalance: 5.22, grantedBalance: 0.1, toppedUpBalance: 5.12, isAvailable: true, checkedAt: 0 };
}

console.log('client tests passed: display/state table, currency symbols, slot wiring, style and dictionaries');
