/**
 * Client half of the API-balance bundle.
 *
 * A compact chip in the composer's right-hand control row (before the submit
 * action) that shows the configured DeepSeek API account balance. Values come
 * from the Host over the private Connection channel; the API key never reaches
 * this file. Hover or focus expands the breakdown, a click forces a refresh,
 * and the value refreshes itself once a minute.
 */
window.__ModuleLoader__.load({
  id: 'dsh-key-balance',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'dsh-key-balance';
    const CHANNEL = '/dsh-key-balance';
    const REFRESH_MS = 60000;
    const LOW_BALANCE_THRESHOLD = 1;

    const SYMBOLS = {
      USD: '$',
      CNY: '¥',
      EUR: '€',
      GBP: '£',
      RUB: '₽',
      JPY: '¥',
      KRW: '₩',
      INR: '₹',
      HKD: 'HK$',
      CAD: 'C$',
      AUD: 'A$',
    };

    const DICTS = {
      en: {
        label: 'Balance',
        loading: '…',
        offline: '—',
        transportNote: 'The DSH transport is not connected, so the balance cannot be requested.',
        invalidKey: 'no access',
        noKey: 'not configured',
        unsupported: 'unsupported',
        rateLimited: 'rate limited',
        error: 'error',
        total: 'Total',
        granted: 'Granted',
        toppedUp: 'Topped up',
        updated: 'Updated',
        available: 'Available',
        yes: 'yes',
        no: 'no',
        stale: 'No connection — last known value is shown.',
        invalidKeyNote: 'The stored API key was rejected. Update it in Settings → Models.',
        noKeyNote: 'No DeepSeek API key is stored for the API-key provider.',
        unsupportedNote: 'The active provider is not the official DeepSeek API-key route, so no balance is requested.',
        lowNote: 'Balance is below {amount}.',
        retry: 'Click to refresh.',
        refreshTitle: 'Refresh balance',
        aria: 'API balance: {value}. Click to refresh.',
      },
      ru: {
        label: 'Баланс',
        loading: '…',
        offline: '—',
        transportNote: 'Соединение с приложением недоступно, поэтому баланс не запрашивается.',
        invalidKey: 'нет доступа',
        noKey: 'не настроен',
        unsupported: 'не поддерживается',
        rateLimited: 'лимит запросов',
        error: 'ошибка',
        total: 'Всего',
        granted: 'Бонусные',
        toppedUp: 'Пополнено',
        updated: 'Обновлено',
        available: 'Доступно',
        yes: 'да',
        no: 'нет',
        stale: 'Нет соединения — показаны последние данные.',
        invalidKeyNote: 'Сохранённый ключ API отклонён. Обновите его в «Настройки → Модели».',
        noKeyNote: 'Для провайдера API-ключа не сохранён ключ DeepSeek.',
        unsupportedNote: 'Активный провайдер не является официальным маршрутом DeepSeek по API-ключу, поэтому баланс не запрашивается.',
        lowNote: 'Баланс ниже {amount}.',
        retry: 'Нажмите, чтобы обновить.',
        refreshTitle: 'Обновить баланс',
        aria: 'Баланс API: {value}. Нажмите, чтобы обновить.',
      },
      zh: {
        label: '余额',
        loading: '…',
        offline: '—',
        transportNote: '应用端连接不可用，无法查询余额。',
        invalidKey: '无访问权限',
        noKey: '未配置',
        unsupported: '不支持',
        rateLimited: '请求受限',
        error: '错误',
        total: '总额',
        granted: '赠送',
        toppedUp: '充值',
        updated: '更新于',
        available: '可用',
        yes: '是',
        no: '否',
        stale: '连接中断 — 显示最近一次数据。',
        invalidKeyNote: '已保存的 API 密钥被拒绝，请在「设置 → 模型」中更新。',
        noKeyNote: 'API 密钥提供方尚未保存 DeepSeek 密钥。',
        unsupportedNote: '当前提供方不是 DeepSeek 官方 API 密钥路由，因此不查询余额。',
        lowNote: '余额低于 {amount}。',
        retry: '点击刷新。',
        refreshTitle: '刷新余额',
        aria: 'API 余额：{value}。点击刷新。',
      },
    };

    const STYLES = `
.dsh-key-balance{position:relative;display:inline-flex;align-items:center;flex:0 0 auto;margin:0 6px 0 0;align-self:center}
.dsh-key-balance__chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.28));border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:12px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color .15s ease,color .15s ease,border-color .15s ease}
.dsh-key-balance__chip:hover{background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.08));color:var(--dsw-alias-label-primary,#111827);border-color:var(--dsw-alias-border-l2,rgba(127,127,127,.38))}
.dsh-key-balance__chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:1px}
.dsh-key-balance__chip.is-warn{color:var(--dsw-alias-state-warn-primary,#b45309);border-color:var(--dsw-alias-state-warn-primary,#b45309)}
.dsh-key-balance__chip.is-error{color:var(--dsw-alias-state-error-primary,#b91c1c);border-color:var(--dsw-alias-state-error-primary,#b91c1c)}
.dsh-key-balance__chip.is-stale{opacity:.72}
.dsh-key-balance__dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:0 0 auto;opacity:.9}
.dsh-key-balance__dot.is-ok{background:var(--dsw-alias-state-success-primary,#15803d)}
.dsh-key-balance__spinner{width:10px;height:10px;border-radius:50%;border:1.5px solid currentColor;border-top-color:transparent;animation:dsh-key-balance-spin .8s linear infinite;flex:0 0 auto}
@keyframes dsh-key-balance-spin{to{transform:rotate(360deg)}}
.dsh-key-balance__tip{position:fixed;inset:auto;right:0;bottom:0;margin:0;z-index:40;display:block;min-width:196px;max-width:min(280px,calc(100vw - 16px));padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:10px;background:var(--dsw-alias-bg-overlay,#ffffff);color:var(--dsw-alias-label-primary,#111827);box-shadow:0 10px 28px rgba(0,0,0,.16);font-size:12px;line-height:1.45;text-align:left;opacity:0;visibility:hidden;transform:translateY(3px);transition:opacity .12s ease,transform .12s ease,visibility .12s;pointer-events:none}
.dsh-key-balance__tip[data-open]{opacity:1;visibility:visible;transform:translateY(0)}
.dsh-key-balance__grid{display:grid;grid-template-columns:auto auto;gap:2px 14px;margin:0}
.dsh-key-balance__grid dt{margin:0;color:var(--dsw-alias-label-secondary,#6b7280);font-weight:400}
.dsh-key-balance__grid dd{margin:0;color:var(--dsw-alias-label-primary,#111827);font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.dsh-key-balance__note{margin:8px 0 0;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.22));color:var(--dsw-alias-label-secondary,#6b7280);max-width:240px}
.dsh-key-balance__note.is-warn{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dsh-key-balance__note.is-error{color:var(--dsw-alias-state-error-primary,#b91c1c)}
.dsh-key-balance__hint{margin:6px 0 0;color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px}
`;

    function money(currency, amount) {
      const value = Number.isFinite(amount) ? Number(amount).toFixed(2) : '—';
      const symbol = SYMBOLS[currency];
      return symbol === undefined ? `${currency} ${value}` : `${symbol}${value}`;
    }

    function readRpc(ctx) {
      let connection;
      try {
        connection = ctx.get?.('connection') ?? ctx.connection;
      } catch {
        connection = undefined;
      }
      return connection !== null && typeof connection === 'object'
        && connection.rpc !== null && typeof connection.rpc === 'object'
        && typeof connection.rpc.call === 'function'
        ? connection.rpc
        : undefined;
    }

    function activeLocale(ctx) {
      try {
        return ctx.locale?.getSnapshot?.().active;
      } catch {
        return undefined;
      }
    }

    function formatTime(ms, locale) {
      try {
        return new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      } catch {
        return '—';
      }
    }

    /**
     * Pure view model: turns the last snapshot plus the current problem into
     * everything the chip renders. Kept separate so the state table can be
     * checked without a DOM or a live connection.
     */
    function composeView({ data, kind, firstLoad, refreshing, t, locale }) {
      const stale = data !== null && (kind === 'network' || kind === 'rate-limit' || kind === 'error');
      const low = data !== null && (data.isAvailable === false || data.totalBalance < LOW_BALANCE_THRESHOLD);
      const broken = kind === 'auth' || kind === 'unconfigured' || kind === 'unsupported';

      let valueText;
      if (data !== null && (kind === null || stale)) {
        valueText = money(data.currency, data.totalBalance);
      } else if (kind === 'auth') {
        valueText = t('invalidKey');
      } else if (kind === 'unconfigured') {
        valueText = t('noKey');
      } else if (kind === 'unsupported') {
        valueText = t('unsupported');
      } else if (kind === 'rate-limit') {
        valueText = t('rateLimited');
      } else if (kind === 'network' || kind === 'no-transport') {
        valueText = t('offline');
      } else if (kind === 'error') {
        valueText = t('error');
      } else if (firstLoad) {
        valueText = t('loading');
      } else {
        valueText = t('offline');
      }

      const display = t('label') + ': ' + valueText;
      const showSpinner = refreshing === true || (firstLoad && data === null && kind === null);

      const rows = [];
      if (data !== null) {
        rows.push([t('total'), money(data.currency, data.totalBalance)]);
        rows.push([t('granted'), money(data.currency, data.grantedBalance)]);
        rows.push([t('toppedUp'), money(data.currency, data.toppedUpBalance)]);
        rows.push([t('updated'), formatTime(data.checkedAt, locale)]);
        rows.push([t('available'), data.isAvailable ? t('yes') : t('no')]);
      }

      let note = null;
      let noteClass = '';
      if (kind === 'auth') {
        note = t('invalidKeyNote');
        noteClass = ' is-error';
      } else if (kind === 'unconfigured') {
        note = t('noKeyNote');
        noteClass = ' is-error';
      } else if (kind === 'unsupported') {
        note = t('unsupportedNote');
        noteClass = ' is-warn';
      } else if (kind === 'no-transport') {
        note = t('transportNote');
        noteClass = ' is-warn';
      } else if (stale) {
        note = t('stale');
        noteClass = ' is-warn';
      } else if (low) {
        note = t('lowNote', { amount: money(data.currency, LOW_BALANCE_THRESHOLD) });
        noteClass = ' is-warn';
      }

      const chipClass = [
        'dsh-key-balance__chip',
        broken || kind === 'no-transport' ? 'is-error' : '',
        !broken && (low || stale) ? 'is-warn' : '',
        stale ? 'is-stale' : '',
      ].filter(Boolean).join(' ');

      return { display, rows, note, noteClass, chipClass, showSpinner, stale, low };
    }

    function BalanceIndicator(props) {
      const ctx = props.ctx;
      const t = ctx.locale.bind(NS);
      const [, rerender] = React.useState(0);
      const [data, setData] = React.useState(null);
      const [problem, setProblem] = React.useState(null);
      const [firstLoad, setFirstLoad] = React.useState(true);
      const [refreshing, setRefreshing] = React.useState(false);
      const dataRef = React.useRef(null);
      const mountedRef = React.useRef(true);
      const chipRef = React.useRef(null);
      const tipRef = React.useRef(null);
      const tipIdRef = React.useRef(null);
      if (tipIdRef.current === null) {
        tipIdRef.current = 'dsh-key-balance-tip-' + Math.random().toString(36).slice(2, 10);
      }
      const tipId = tipIdRef.current;

      dataRef.current = data;

      // The composer clips its own overflow, so the breakdown is anchored to the
      // viewport at the chip's measured position instead of the chip box.
      const placeTip = React.useCallback(() => {
        const chip = chipRef.current;
        const tip = tipRef.current;
        if (chip === null || tip === null || typeof window === 'undefined') return;
        const rect = chip.getBoundingClientRect();
        const right = Math.max(8, window.innerWidth - rect.right);
        tip.style.right = right + 'px';
        tip.style.bottom = Math.max(8, window.innerHeight - rect.top + 8) + 'px';
      }, []);

      // The chip lives inside the docked composer, which creates its own stacking
      // context. A fixed-position child would be painted under the message list, so
      // the tooltip is promoted to the browser's top layer (Popover API) while it
      // is open. `data-open` keeps the same overlay working if Popover is absent.
      const setTip = React.useCallback(open => {
        const tip = tipRef.current;
        if (tip === null) return;
        if (open) {
          placeTip();
          tip.setAttribute('data-open', '');
          if (typeof tip.showPopover === 'function') {
            try {
              if (!tip.matches(':popover-open')) tip.showPopover();
            } catch {
              // A detached or already-closed popover must never break the chip.
            }
          }
          return;
        }
        tip.removeAttribute('data-open');
        if (typeof tip.hidePopover === 'function') {
          try {
            if (tip.matches(':popover-open')) tip.hidePopover();
          } catch {
            // Ignore races while the component unmounts.
          }
        }
      }, [placeTip]);

      React.useEffect(() => {
        const locale = ctx.locale;
        if (!locale || typeof locale.subscribe !== 'function') return undefined;
        return locale.subscribe(() => rerender(value => value + 1));
      }, [ctx]);

      const load = React.useCallback(async force => {
        if (!force && typeof document !== 'undefined' && document.hidden) return;
        const rpc = readRpc(ctx);
        if (rpc === undefined) {
          if (mountedRef.current) {
            setProblem({ kind: 'no-transport' });
            setFirstLoad(false);
          }
          return;
        }
        if (mountedRef.current) setRefreshing(true);
        try {
          const result = await rpc.call(CHANNEL, 'balance', force ? { force: true } : {});
          if (!mountedRef.current) return;
          const value = result !== null && typeof result === 'object' && result.ok === true ? result.value : undefined;
          if (value !== null && typeof value === 'object' && value.status === 'ok') {
            setData(value);
            setProblem(null);
            return;
          }
          const kind = value !== null && typeof value === 'object' && typeof value.status === 'string' ? value.status : 'network';
          setProblem({ kind });
        } catch {
          if (mountedRef.current) setProblem({ kind: 'network' });
        } finally {
          if (mountedRef.current) {
            setRefreshing(false);
            setFirstLoad(false);
          }
        }
      }, [ctx]);

      React.useEffect(() => {
        mountedRef.current = true;
        void load(false);
        const timer = setInterval(() => { void load(false); }, REFRESH_MS);
        const onVisibility = () => { if (document.visibilityState === 'visible') void load(false); };
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
          mountedRef.current = false;
          clearInterval(timer);
          document.removeEventListener('visibilitychange', onVisibility);
        };
      }, [load]);

      const view = composeView({
        data,
        kind: problem === null ? null : problem.kind,
        firstLoad,
        refreshing,
        t,
        locale: activeLocale(ctx),
      });
      const { display, rows, note, noteClass, chipClass, showSpinner, stale, low } = view;

      const tipChildren = [];
      if (rows.length > 0) {
        tipChildren.push(h('dl', { className: 'dsh-key-balance__grid', key: 'grid' },
          rows.map(([key, value], index) => [
            h('dt', { key: 'k' + index }, key),
            h('dd', { key: 'v' + index }, value),
          ])));
      }
      if (note !== null) tipChildren.push(h('p', { className: 'dsh-key-balance__note' + noteClass, key: 'note' }, note));
      tipChildren.push(h('p', { className: 'dsh-key-balance__hint', key: 'hint' }, t('retry')));

      return h('span', {
        className: 'dsh-key-balance',
        onMouseEnter: () => setTip(true),
        onMouseLeave: () => setTip(false),
      },
        h('button', {
          ref: chipRef,
          type: 'button',
          className: chipClass,
          'aria-label': t('aria', { value: display }),
          'aria-describedby': tipId,
          onFocus: () => setTip(true),
          onBlur: () => setTip(false),
          onClick: () => { void load(true); },
        },
        showSpinner
          ? h('span', { className: 'dsh-key-balance__spinner', key: 'spinner', 'aria-hidden': true })
          : h('span', {
            className: 'dsh-key-balance__dot' + (data !== null && data.isAvailable && !low && !stale ? ' is-ok' : ''),
            key: 'dot',
            'aria-hidden': true,
          }),
        h('span', { key: 'text' }, display)),
        h('span', {
          ref: tipRef,
          id: tipId,
          className: 'dsh-key-balance__tip',
          role: 'tooltip',
          popover: 'manual',
        }, tipChildren));
    }

    function Indicator(props) {
      return h(BalanceIndicator, { ...props, ctx: props.ctx });
    }

    const inject = ['slots', 'locale'];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { en: DICTS.en, ru: DICTS.ru, zh: DICTS.zh }), 'dsh-key-balance: dictionaries');
      ctx.effect(() => {
        const style = document.createElement('style');
        style.id = 'dsh-key-balance-style';
        style.textContent = STYLES;
        document.head.append(style);
        return () => { style.remove(); };
      }, 'dsh-key-balance: styles');
      ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
        name: 'conversation.input.right',
        id: 'dsh-key-balance',
        order: 20,
      }, props => h(BalanceIndicator, { ...props, ctx })));
    }

    return { name: 'dsh-key-balance', inject, apply, composeView, money };
  },
});
