# Публикация в маркет плагинов DSH

## Статус

Плагин опубликован и готов к установке из GitHub:

- репозиторий: <https://github.com/LabrotWOW/dsh-key-balance>
- релиз `v1.0.0` с npm-совместимым `.tgz`: <https://github.com/LabrotWOW/dsh-key-balance/releases/tag/v1.0.0>
- заявка в каталог `awesome-dsh-plugin`: <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/20601>
- тема репозитория `dsh-plugin` добавлена, `dsh.bundle` объявлен, скриншоты лежат в `screenshots.json`.

Каталог принимает репозитории не младше 24 часов. PR уже открыт: проверка возраста перезапускается автоматически и станет зелёной примерно через сутки — повторно отправлять или пушить ничего не нужно. После мержа витрина `awesome-dsh-plugin.com` и «Маркет плагинов» подхватят запись сами, обычно в течение суток.

## Установка прямо сейчас

```sh
dsh plugin add github:LabrotWOW/dsh-key-balance
```

Или из локальной папки:

```text
plugin_manager action=install_bundle target="<абсолютный путь к папке плагина>"
```

После установки обновите окно DSH. Индикатор появится в правом нижнем углу строки ввода, перед кнопкой отправки, если активен официальный провайдер `deepseek-official` и настроен ключ.

## npm (необязательно)

Каталог умеет устанавливать плагины напрямую из GitHub, поэтому npm не обязателен. Если пакет понадобится в npm:

```sh
npm login
npm publish --access public
npm view dsh-key-balance version dist.tarball
```

Перед публикацией проверьте состав:

```sh
npm pack --dry-run
```

В архиве должны быть `index.js`, `client.js`, `cordis.patch.yml`, `locale/`, `detail/`, `icon.svg`, `assets/`, `README*.md`, `LICENSE`, `CHANGELOG.md`, `SECURITY.md`, `screenshots.json` — и не должно быть `scripts/`, `.github/`, `.npm-cache/`, `.research/`, `.probe`.

После публикации в npm замените команду установки в README на `dsh plugin add dsh-key-balance` и обновите запись каталога (npm определится автоматически).

## Как устроена заявка в каталог

Заявка — один YAML-файл `data/plugins/<owner>__<repo>.yml` в репозитории `awesome-dsh-plugin/awesome-dsh-plugin`. Для этого плагина он лежит в `market/LabrotWOW__dsh-key-balance.yml` и уже отправлен в PR #20601 (имя файла обязано совпадать с owner в URL, с учётом регистра):

```yaml
url: https://github.com/LabrotWOW/dsh-key-balance
name: LabrotWOW/dsh-key-balance
category: usage
description:
  en: "Shows the configured DeepSeek API account balance in the DSH message composer, fetched host-side from the official endpoint."
  zh: "在 DSH 输入框中显示已配置的 DeepSeek API 账户余额，由宿主端从官方接口获取。"
icon: https://raw.githubusercontent.com/LabrotWOW/dsh-key-balance/main/assets/icon-180.png
```

Правила каталога, которые уже соблюдены:

- публичный репозиторий с `dsh.bundle` в `package.json` (не только `dsh.client`);
- тема `dsh-plugin`;
- `category: usage` — раздел «Usage & Billing»;
- описание без маркетинговых эпитетов, по фактическому поведению;
- 1–8 скриншотов через `screenshots.json` рядом с `package.json`;
- иконка — GitHub-hosted PNG 180×180.

## Проверка перед обновлением версии

```sh
npm test
npm pack --dry-run
node scripts/host-test.mjs
node scripts/client-test.mjs
```

Для новой версии поднимите `version` в `package.json`, добавьте запись в `CHANGELOG.md`, создайте тег `vX.Y.Z` и GitHub Release с `.tgz`, затем при необходимости обновите PR каталога.

## Безопасность

Плагин не сохраняет и не логирует ключ. Host-половина читает ключ через штатный `ctx.credentials` в момент запроса, обращается только к `https://api.deepseek.com/user/balance` и передаёт клиенту исключительно числовой баланс, валюту, время проверки и статус. Подробности — в `SECURITY.md`.
