# Публикация в маркет плагинов DSH

Пакет полностью подготовлен. Ниже — что уже сделано и что осталось сделать вам: заменить `OWNER`, создать репозиторий, опубликовать в npm и отправить заявку в каталог.

## Что уже готово

- `package.json` — имя `dsh-key-balance`, версия `1.0.0`, `license`, `repository`, `homepage`, `bugs`, `keywords`, `engines`, `files`, `dsh.bundle` и `dsh.client`.
- `cordis.patch.yml` — манифест бандла, строка `dsh-key-balance`.
- `README.md` (английский, основной для GitHub/npm), `README.ru.md`, `README.zh.md`.
- `CHANGELOG.md`, `SECURITY.md`, `LICENSE` (MIT).
- `locale/{en,ru,zh}.json` и `detail/DETAIL{,.ru,.zh}.md` — карточка и подробное описание в менеджере плагинов на трёх языках.
- `assets/` — иконки 180/512 px и два настоящих скриншота интерфейса.
- `screenshots.json` — 1–8 скриншотов для витрины каталога.
- `scripts/host-test.mjs`, `scripts/client-test.mjs` — синтаксис и тесты Host/Client без внешних зависимостей.
- `market/OWNER__dsh-key-balance.yml` — готовый файл заявки в каталог.

## Шаг 1. Заменить плейсхолдер OWNER

В репозитории остались только текстовые ссылки `OWNER`. Замените их на ваш GitHub-логин (в нижнем регистре, как в URL) в файлах:

- `package.json` (`homepage`, `repository.url`, `bugs.url`);
- `README.md`, `README.ru.md`, `README.zh.md`;
- `market/OWNER__dsh-key-balance.yml` — заодно переименуйте файл в `<owner>__dsh-key-balance.yml`;
- `PUBLISHING.md` (этот файл, по желанию).

PowerShell из корня проекта:

```powershell
$files = 'package.json','README.md','README.ru.md','README.zh.md','PUBLISHING.md','market\OWNER__dsh-key-balance.yml'
foreach ($f in $files) {
  (Get-Content $f -Raw) -replace 'OWNER', 'ваш-логин' | Set-Content $f -NoNewline
}
Rename-Item market\OWNER__dsh-key-balance.yml market\ваш-логин__dsh-key-balance.yml
```

Проверка, что плейсхолдеров не осталось:

```powershell
Select-String -Path package.json,README*.md,market\*.yml -Pattern 'OWNER'
```

## Шаг 2. Создать репозиторий GitHub

Имя репозитория — `dsh-key-balance`. Репозиторий должен быть публичным: каталог и витрина читают его без токена.

```sh
git init
git add .
git commit -m "feat: DeepSeek API balance chip for the DSH composer"
git branch -M main
git remote add origin https://github.com/<owner>/dsh-key-balance.git
git push -u origin main
```

В настройках репозитория добавьте темы (Topics): `dsh-plugin`, `deepseek`, `dsh`, `balance`.

Требование каталога: репозиторий должен существовать **не менее суток** до отправки заявки. Заявку можно подготовить заранее, но PR отправляйте на следующий день.

## Шаг 3. Проверить пакет локально

```sh
npm test
npm pack --dry-run
```

В архиве должны быть `index.js`, `client.js`, `cordis.patch.yml`, `locale/`, `detail/`, `icon.svg`, `assets/`, `README*.md`, `LICENSE`, `CHANGELOG.md`, `SECURITY.md`, `screenshots.json` — и не должно быть `scripts/`, `.github/`, `.npm-cache/`, `.research/`, `.probe`.

Дополнительно можно повторить реальную проверку через уже установленный плагин: наведите курсор на индикатор и нажмите на него — значение обновится с официального эндпоинта.

## Шаг 4. Опубликовать в npm

Имя `dsh-api-balance` в npm занято чужим плагином, поэтому публикуется новое имя `dsh-key-balance` (на момент подготовки оно свободно).

```sh
npm login
npm publish --access public
```

Проверьте, что реестр отдаёт именно вашу версию и архив скачивается:

```sh
npm view dsh-key-balance version
npm view dsh-key-balance dist-tags.latest
npm view dsh-key-balance dist.tarball
```

Если `latest` не равен `1.0.0`, подождите минуту и повторите; при расхождении проверьте `npm view dsh-key-balance versions --json`. Зеркала иногда кэшируют `0.0.0-stage` — ориентируйтесь на официальный `registry.npmjs.org`.

Публикация в npm не обязательна: каталог умеет устанавливать и с GitHub (`dsh plugin add github:<owner>/dsh-key-balance`). Но с npm установка быстрее и витрина показывает версию.

## Шаг 5. Проверить установку в чистом профиле DSH

```sh
dsh plugin add dsh-key-balance
```

или без npm:

```sh
dsh plugin add github:<owner>/dsh-key-balance
```

После установки обновите окно DSH. Проверьте:

1. Индикатор `Баланс: $…` появился в строке композера перед кнопкой отправки.
2. Кнопки отправки и вложения работают, индикатор их не перекрывает.
3. Наведение/фокус открывают разбивку; клик обновляет значение.
4. Светлая и тёмная тема, русский и английский интерфейс.
5. Отключение и повторное включение через менеджер плагинов не ломает интерфейс.

## Шаг 6. Заявка в каталог

Каталог — это репозиторий `awesome-dsh-plugin/awesome-dsh-plugin`, а не приложение маркета. Одна заявка = один YAML-файл.

1. Сделайте форк `https://github.com/awesome-dsh-plugin/awesome-dsh-plugin`.
2. Скопируйте `market/<owner>__dsh-key-balance.yml` в `data/plugins/<owner>__dsh-key-balance.yml`.
3. Убедитесь, что имя файла совпадает со слагом из `url` (`<owner>__dsh-key-balance.yml`), в YAML нет комментариев, описание — одна строка с точкой в конце.
4. Отправьте PR с заголовком вида `Add dsh-key-balance` и коротким описанием плагина.

Готовое содержимое файла:

```yaml
url: https://github.com/<owner>/dsh-key-balance
name: <owner>/dsh-key-balance
category: usage
description:
  en: "Shows the configured DeepSeek API account balance in the DSH message composer, fetched host-side from the official endpoint."
icon: https://raw.githubusercontent.com/<owner>/dsh-key-balance/main/assets/icon-180.png
```

Почему так:

- `category: usage` — раздел «Usage & Billing» / «用量与计费».
- `description.en` проверяется по коду; формулировка соответствует фактическому поведению.
- `icon` — растровый PNG ~180 px на GitHub, как требует каталог (SVG и сторонние хостинги отклоняются).
- `npm:` не указывается: каталог определяет пакет сам по `package.json`.
- Скриншоты подхватываются из `screenshots.json` в корне репозитория.

После мержа витрина и маркет подхватывают запись автоматически, обычно в течение суток. PR с более чем тремя записями отклоняется; CI проверяет `dsh.bundle`, возраст репозитория, формат записей и сборку сайта.

## Обновления после публикации

1. Поднимите `version` в `package.json` по SemVer.
2. Добавьте запись в `CHANGELOG.md`.
3. `npm publish --access public`.
4. Если менялись скриншоты — обновите файлы в `assets/`; имена оставьте прежними, чтобы ссылки в витрине не устарели.
5. Тег и GitHub Release (по желанию) — каталог поддерживает установку из `.tgz` GitHub Release через поле `tarball`.

## Частые проблемы

| Симптом | Причина и решение |
| --- | --- |
| `npm error EPERM ... _cacache` | Кэш npm вне рабочей папки; запустите `npm --cache .npm-cache publish --access public` из корня проекта. |
| `plugin_manager` пишет `ERR_PNPM_FETCH_404` для `@deepseek-ai/*` | Официальные пакеты нельзя объявлять в `dependencies`; в этом плагине их нет вовсе, runtime-зависимостей тоже. |
| Плагин установился, но индикатора нет | Проверьте, что активный провайдер — `deepseek-official` с базовым URL на `api.deepseek.com`, и что ключ сохранён в DSH. Обновите страницу. |
| В каталоге не появился `npm` | Пакет ещё не опубликован или имя в `package.json` не совпадает с опубликованным. |
| Заявку отклонили из-за `dsh.client` | В `package.json` обязан быть `dsh.bundle.patch`; он есть. Проверьте, что не удалили блок `dsh.bundle`. |

## Чек-лист перед PR

- [ ] `OWNER` заменён во всех файлах, репозиторий существует и публичен.
- [ ] Тема `dsh-plugin` добавлена, репозиторию больше суток.
- [ ] `npm test` и `npm pack --dry-run` проходят.
- [ ] Версия в npm совпадает с `package.json`.
- [ ] Установка в чистом профиле проверена, индикатор работает.
- [ ] `data/plugins/<owner>__dsh-key-balance.yml` без комментариев, описание с точкой.
- [ ] Скриншоты в `assets/` соответствуют текущему интерфейсу.
