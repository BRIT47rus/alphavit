# Витрина «Буквоша» — PWA: manifest, service worker, офлайн, установка (2026-11-18)

Ветка: `showcase-pwa-2026-11-18` (worktree `alphavit-pwa/`, от `origin/main` = `ce6a6fa`). Сборка: BUILD `6064cc21`.
Проверки и цифры — `showcase/VERIFICATION.md`, раздел «PWA».

## Что сделано

| Файл | Что |
|---|---|
| `showcase/src/root/sw.js` | Ручной service worker, без библиотек. 1.40 КБ gzip (бюджет 3 КБ) |
| `showcase/src/root/offline.html` | Офлайн-страница: без скриптов, `noindex`, не в sitemap |
| `showcase/src/root/manifest.webmanifest` | `display: standalone`, `start_url: /`, иконки 192/512 + maskable 512 |
| `showcase/src/assets/icons/` | `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon-180.png` (→ `/img/icons/`) |
| `showcase/src/partials/pwa.html` | Баннер `#pwa`: три варианта (Android-установка, iOS-инструкция, «новая версия») |
| `showcase/src/scripts/main.js` | Регистрация SW, счётчик визитов, баннеры. JS 2.64 КБ gzip (было 1.86) |
| `showcase/src/styles/main.css` | Стили баннера (`position: fixed`, без анимации) и `[hidden]` |
| `showcase/src/pages/*.html` (6) | `<link rel="manifest">`, `apple-touch-icon`. `/play/` не тронут |
| `showcase/src/pages/index.html` | FAQ «Нужен ли интернет?»: было «Оффлайн-режима нет» — переписано под новое поведение |
| `showcase/scripts/build.mjs` | Метка сборки в `sw.js`, вставка баннера (кроме `/play/`), проверки 5.8 (SW, PRECACHE, манифест, offline, PWA-код не на `/play/`). Бюджет JS снижен со 100 КБ до 3 КБ |
| `showcase/scripts/serve.mjs` | MIME `application/manifest+json` для превью |
| `showcase/dist/` | Пересобран (в git — через `force-add`, как и раньше) |

## Архитектура

**Кэши.** Имена `bukvosha-static-v1-<BUILD>` и `bukvosha-pages-v1-<BUILD>`. `<BUILD>` — хэш содержимого `dist/` (sha1, без `sw.js`, `sitemap.xml`, `robots.txt`, отчёта: они меняются каждый день и не должны гонять кэш). Сборка подставляет его в `sw.js`:
- новый деплой → новые байты `sw.js` → браузер обновляет SW;
- новые имена кэшей → `activate` удаляет все `bukvosha-*` старых сборок;
- если контент не менялся — BUILD тот же (проверено: откат правки вернул `6064cc21`).

**Стратегии (`fetch`-обработчик):**

| Запрос | Стратегия |
|---|---|
| Навигация (`mode: navigate`) | **network-first**; успешный ответ кладётся в pages-кэш; сеть недоступна → кэш по pathname → `offline.html` |
| `/css/`, `/js/` | stale-while-revalidate (фон обновляет `e.waitUntil`) |
| `/img/` | cache-first внутри своей сборки |
| Чужие домены (РСЯ, SDK, аналитика) | не перехватываются (`origin !== self.location.origin` → return) |
| `/play/` | не перехватывается и не кэшируется |
| `robots.txt`, `sitemap.xml`, `ads.txt`, `app-ads.txt`, `manifest` | не перехватываются (только сеть) |

**Precache** при `install`: 6 индексируемых страниц + `offline.html` + манифест + css/js + логотип, favicon, иконки 192/512. Загрузка с `cache: 'reload'`; ошибка одного файла не валит установку.

**Обновления.** `skipWaiting` в `install`, `clients.claim` в `activate`. В `main.js` баннер «Доступна новая версия» показывается **только** если при загрузке страницы уже был контроллер (`hadSW`) и пришёл `controllerchange`. Первая установка баннера не даёт, авто-перезагрузки нет — цикла быть не может.

**Установка.** `beforeinstallprompt` сохраняется и показывается после 2 визитов. Визит = новая сессия вкладки (`sessionStorage`-флаг), счётчик — `localStorage` `bukvosha_visits`. «Не сейчас» (и отказ в нативном prompt) → `bukvosha_install_later` на 30 дней. На iOS — инструкция с иконкой «Поделиться», prompt не вызывается. Уже установленное приложение (`display-mode: standalone`) баннер не получает.

## SEO-безопасность

- HTML никогда не отдаётся из кэша первым. Проверено: изменённый HTML подтягивается сразу (тест «маркер»).
- Краулеры SW не выполняют, а поскольку HTML network-first, их ответ — всегда свежий. UA-проверка в `fetch` не нужна и не добавлялась (её легко сломать).
- Каждая страница — свой HTML, shell не подменяется.
- `offline.html` — `noindex`, не в sitemap (проверка в `build.mjs`).
- `/play/` — noindex, без SW-кода, без баннера (проверка в `build.mjs`), вне кэша.
- Canonical, meta, JSON-LD, sitemap — не менялись. Сборка проверяет их как раньше (build OK).
- Адаптив 320–1440: 40 из 40 замеров `scrollWidth − clientWidth = 0`.

## Что проверено

- `node scripts/build.mjs` — exit 0; `html-validate@8` по `dist/**/*.html` — exit 0.
- headless Chrome через CDP (временный стенд в `%TEMP%`, в репозиторий не коммитился):
  - регистрация: `controlled: true`, `activated`, scope `/`;
  - сеть-первой: маркер в HTML виден сразу;
  - офлайн (сервер остановлен): `/bukvosha/`, `/`, `/subscription/` открываются, CSS из кэша; неизвестный адрес → «Нет подключения»; `/play/bukvosha/` → ошибка сети (не в кэше);
  - обновление: пересборка → BUILD `61fdfbb9`, `controllerchange`, баннер «новая версия», старые кэши удалены;
  - баннеры: Android (синтетическое `beforeinstallprompt`), скрытие после «Не сейчас» и перезагрузки, 1 визит — не показан, iOS-инструкция;
  - консоль: 0 ошибок и 0 4xx/5xx вне офлайн-теста;
  - `Page.getInstallabilityErrors` → `[]`, манифест распознан.
- Lighthouse 13.6, mobile, `/`, `/bukvosha/`, `/subscription/`, `/privacy/`: Perf 100 / 100 / 100 / 99, SEO 100, BP 100, A11y 100.

## Что не проверено

- **Категория PWA в Lighthouse.** В 13.6 её нет: аудиты `installable-manifest`, `service-worker`, `maskable-icon` удалены из конфига. Установимость проверена через CDP (`getInstallabilityErrors`), это то же, что показывает DevTools.
- **Реальные устройства.** Android Chrome (установка, офлайн, обновление) и iOS Safari (инструкция, SW) — не проверялись. Эмуляция не заменяет тач.
- **Настоящий `beforeinstallprompt`.** Проверено синтетическим событием. Chrome выдаёт его по своим критериям (вовлечённость), в headless не воспроизводится.
- **Прод.** REG.RU: HTTPS (Let's Encrypt) для SW, MIME `manifest.webmanifest` и `sw.js` на сервере, размер и кэш-заголовки. Домен — `.example`, проверить после подстановки `SITE_URL`.
- **Google Search Console / Яндекс.Вебмастер.** «Проверка URL» после деплоя: убедиться, что HTML не устаревший.
- **РСЯ.** Блоки не подключены. Что запросы `an.yandex.ru` и подобные не перехватываются — по коду, без проверки в сети.

## Отклонения от ТЗ

- Файлы в `src/root/` (как `ads.txt`), а не `public/`: так устроен проект. `sw.js` — там же, с токеном `__BUILD__`.
- `src/partials/head.html` в проекте не существует: `<link rel="manifest">` и `apple-touch-icon` добавлены в `<head>` шести страниц напрямую.
- Иконки растеризованы headless Chrome из `logo-360.webp` (в проекте нет ни ImageMagick, ни ffmpeg, ни sharp). Исходный HTML-шаблон не коммитился.
- Workbox не использовался ни в рантайме, ни на сборке: ручной `sw.js` уложился в 1.4 КБ gzip.
- Баннер стоит снизу (`fixed`). На 390 px при верхнем положении страницы не перекрывает CTA «Играть» (по замеру: CTA 602–674, баннер 681–792). На 320 px и при прокрутке не проверялось: баннер может закрыть часть контента до нажатия «Не сейчас».

## Вопросы владельцу

1. **Офлайн игры** не делается (игра в iframe/поддомене, вне скоупа). Нужна отдельная волна, если хотите офлайн-игру.
2. **`skipWaiting` + `clients.claim`.** Новый SW забирает открытые вкладки сразу. Открытая страница может на короткое время смешивать старый JS с новыми ассетами, пока пользователь не нажмёт «Обновить». Если нужна строгая схема, перейти на «ждать закрытия вкладок» (`skipWaiting` убрать, баннер вызывает `postMessage`).
3. **Счётчик визитов** считает новую вкладку как визит. Если нужно «день за днём» — поменять ключ.
4. **Баннер «новая версия»** показывается. Если не нужен — убрать вариант `update` из `pwa.html` и `controllerchange` из `main.js`; тогда пользователь может долго сидеть на старой версии (SW всё равно обновится сам).
5. **Иконки** — сгенерированы из логотипа с градиентным фоном. Если есть исходник 1024×1024 (SVG/PNG) от дизайнера, лучше заменить.

## Как обновлять

- Любая правка `showcase/src` → `node scripts/build.mjs` → новый BUILD, SW обновится у пользователей при следующем визите.
- Новые страницы в PRECACHE — править список в `sw.js`; сборка проверит, что файлы существуют.
- Не расширять `fetch`-обработчик на кросс-доменные запросы и на `/play/`.
