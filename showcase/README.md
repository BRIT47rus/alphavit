# Витрина «Буквоша» (showcase)

SEO-оптимизированный статический сайт-витрина детских игр: **«Буквоша»** (игра-азбука,
готова) и **«Цифры»** (в разработке), плюс страница платной подписки «Буквоша+».
Живёт отдельно от Expo-игры и **не** входит в её бандл — ноль влияния на `npx expo export`.

## Стек и обоснование

**Чистый HTML + CSS + ~2 КБ vanilla JS, zero-dependency Node-сборка** (допустимая
альтернатива Astro из ТЗ). Почему не Astro: сайт — 6 статических страниц и один
noindex-плеер; Astro дал бы тот же результат, но добавил бы вторую тулчейн-сборку
в репо, где окружение ограничено (нет `bun`, PowerShell-политика, только `npx.cmd`).
Плюс полный контроль мета-тегов в статике (известная проблема SSG-мета у Expo Router —
`docs/seo-2026-11-13.md`, п. 8).

Итог: **JS на страницу 1.85 КБ gzip** (лимит 2 КБ), CSS минифицируется сборкой,
все категории Lighthouse (mobile) = 100, CLS 0, LCP 1.2–1.4 с.

## Структура

```
showcase/
├── package.json              # npm run build / npm run serve
├── src/
│   ├── config.mjs            # ← GAME_URL, SITE_URL, цена и ЮKassa, контакты (ЕДИНСТВЕННОЕ место настроек)
│   ├── partials/
│   │   ├── header.html       # общая шапка и мобильное меню (вставляет сборка)
│   │   └── footer.html       # общий подвал + кнопки RuStore / VK Play (неактивны)
│   ├── pages/                # index (хаб), bukvosha, cifry, subscription, about, play-bukvosha
│   ├── styles/theme.css      # тёплые токены (производные от src/utils/theme.ts, дата в шапке)
│   ├── styles/main.css       # раскладка, бургер, аккордеоны, слайдер, CTA
│   ├── scripts/main.js       # бургер, слайдер, модалка «Цифры», форма подписки (mailto)
│   ├── scripts/subscription.js # форма оплаты и активация по коду (только /subscription/)
│   └── assets/               # logo-360.webp, og-cover.jpg, favicon.png, screenshot-1..3.webp,
│                             # screens/bukvosha/01–05.webp (скриншоты игры 1200×750)
├── scripts/build.mjs         # сборка + robots/sitemap + SEO-чек + краулер ссылок + проверки
├── scripts/serve.mjs         # локальный предпросмотр (http://localhost:4321/)
├── scripts/indexnow.mjs      # отправка изменённых URL в IndexNow (после деплоя)
├── backend/payment/          # PHP-бэкенд оплаты ЮKassa (НЕ в dist: заливается на хостинг в /payment/)
├── backend/feedback/         # PHP-бэкенд обратной связи (НЕ в dist: заливается на хостинг в /feedback/)
├── lighthouse/               # слим-отчёты Lighthouse (hub.json, bukvosha.json, subscription.json)
├── dist/                     # собранный сайт (результат npm run build)
├── VERIFICATION.md           # отчёт по проверкам ТЗ
└── README.md
```

Общие шапка и подвал живут в `src/partials/` и вставляются сборкой в место
токенов `<!--HEADER-->` / `<!--FOOTER-->`. Пункт меню текущей страницы получает
`aria-current` автоматически.

## Сборка и предпросмотр

```bash
cd showcase
npm run build      # node scripts/build.mjs → dist/, проверки, exit 1 при ошибке
npm run serve      # http://localhost:4321/
```

Сборка не требует установки зависимостей (`package.json` без dependencies).
Node ≥ 18.

## Где что менять

| Что | Где |
|---|---|
| Домен витрины | `src/config.mjs` → `SITE_URL` (сейчас плейсхолдер `https://bukvosha.example`) |
| Ссылка на игру в Яндекс Играх | `src/config.mjs` → `GAME_URL` (пусто → «Играть» ведёт на noindex-заглушку `/play/bukvosha/`) |
| Цена подписки | `src/config.mjs` → `SUBSCRIPTION_PRICE` (пусто → «Цена скоро») |
| Оплата подписки | `src/config.mjs` → `PAYMENT_CREATE_URL`, `PAYMENT_CHECK_URL` (относительные пути на том же домене). Бэкенд и настройка — `backend/payment/`, см. `docs/yookassa-backend-2026-11-18.md` |
| Обратная связь | Кнопка и модалка — `src/partials/footer.html`/`footer.en.html`, логика — `src/scripts/feedback.js`; адреса получателя/отправителя — константы в `backend/feedback/feedback.php` |
| Контакты, Telegram | `src/config.mjs` → `CONTACT_EMAIL`, `CONTACT_TELEGRAM` (пустые) |
| Ссылки RuStore / VK Play | `src/partials/footer.html` — заменить `<button disabled>` на `<a href target="_blank" rel="noopener">` |
| Скриншоты игры | `src/assets/screens/bukvosha/01–05.webp` (1200×750) + `alt` в `pages/index.html`, `pages/bukvosha.html` |
| Токены темы | `src/styles/theme.css` (синхронизация с `src/utils/theme.ts`; при смене палитры игры — обновить дату) |
| Контент страниц | `src/pages/*.html` (обычный HTML, без шаблонизатора) |
| Слоган | `src/config.mjs` → `SLOGAN` **и** `src/partials/*.html`, `pages/*.html` (продублирован в HTML) |

`GAME_URL` после заполнения: кнопка «Играть» на `/bukvosha/` становится внешней
ссылкой (`target="_blank" rel="noopener"`), а `/play/bukvosha/` превращается
в мгновенный редирект (meta refresh).

`SUBSCRIPTION_PRICE` подставляется в `/subscription/` сборкой. Форма оплаты выводится,
только если заданы `SUBSCRIPTION_PRICE` и `PAYMENT_CREATE_URL`; пока цена `null`, кнопка
неактивна и написано «скоро». Цена в `src/config.mjs` и `price` в `backend/payment/config.php`
должны совпадать.

### Бэкенд оплаты (`backend/payment/`)

Не часть сборки: `schema.sql` (таблица `paid_users`), `config.example.php` (шаблон; реальный
`config.php` с ключами — только на сервере, не в git), `lib.php`, `create.php`, `webhook.php`,
`check.php`, `.htaccess`. Деплой на хостинг: содержимое папки → `/payment/` рядом с `dist/`.
Вебхук не доверяет телу: статус и сумму перепроверяет через `GET /v3/payments/{id}`.

### Бэкенд обратной связи (`backend/feedback/`)

Один самодостаточный `feedback.php` — без `config.php` (секретов нет: `mail()` шлёт MTA
хостинга; при смене почты править константы `MAIL_FROM`/`MAIL_TO` в шапке файла).
Форма в подвале отправляет fetch с `FormData` (e-mail*, сообщение* ≤ 4000 символов,
картинка ≤ 5 МБ — jpg/png/webp/gif по реальному MIME, honeypot-поле для ботов).
Ответ — JSON (`{ok:true}` / `{error:...}`); письмо уходит владельцу
(`bukwosha@mail.ru`), Reply-To = автор формы, картинка — вложением.
Спам-защита: honeypot (заполнен → тихий ok без письма) + лимит 5 писем/час с одного IP.
Деплой: содержимое папки → `/feedback/` на хостинге (шаг в `deploy-showcase.yml`).

## Деплой

Собранный `dist/` — чистая статика, подойдёт любой хостинг:

- **Netlify/Vercel**: build command `npm run build` (из корня `showcase/`),
  publish directory `showcase/dist`.
- **GitHub Pages**: коммит `dist/` в ветку `gh-pages` (или Action с тем же build).
- **Яндекс.Облако / S3**: загрузить содержимое `dist/`.

Перед публикацией обязательно: заполнить `SITE_URL` (реальный домен) и
`GAME_URL`; поиском по `dist/` убедиться, что `bukvosha.example` нигде не
осталось (сборка предупреждает WARN-ом).

## Ссылка между витриной и игрой

Витрина — **не** входит в Expo-сборку. Игра (`/` Expo) остаётся как есть.
Плеер `/play/bukvosha/` — noindex (мета `robots: noindex, nofollow`; в
robots.txt НЕ запрещён, чтобы робот видел noindex — 2026-12-02) и существует,
пока `GAME_URL` пуст.

## Подписка и RuStore (вариант A)

- `/subscription/` — страница платной подписки «Буквоша+». В **приложении**
  RuStore ссылок на неё, на ЮKassa и на оплату нет; текст страницы прямо говорит:
  «Подписка действует на сайте. В мобильном приложении RuStore — бесплатная версия с рекламой».
- Тексты про оплату, чек, восстановление по коду и СБП — **черновик из ТЗ**, требуют
  подтверждения владельцем до публикации.
- Блок активации по коду (`#activate`) работает через `check.php`: успешный код сохраняет
  `localStorage.bukvosha_subscription = 'active'` на этом устройстве. Код приходит на e-mail
  после оплаты (вебхук ЮKassa).

## Отличия от ТЗ (осознанные)

1. **`config.mjs` вместо `config.ts`** — у витрины нет TS-тулчейна; контракт тот же.
2. **Скриншоты лежат в `src/assets/screens/bukvosha/`** (а не в `public/`): сборщик
   копирует `src/assets` в `dist/img/`, как и остальные ассеты. Снимки сделаны с
   реальной веб-сборки игры (1280×800, сжаты в webp 1200×750): главное меню,
   «Найди букву», «Собери слово», «Алфавит», «Буква потерялась».
3. **Картинка спящего кота не найдена** в проекте (есть только Rive-маскот и
   референс с бодрым котом). Для карточки «Цифры» использован fallback — эмодзи 🐱
   в круглой подложке. Нужна реальная иллюстрация.
4. **Логотип в hero и шапке** — буквы цветом `DEEP_LETTER_COLORS` из игры
   (затемнение 50 %), а не пастельные `LETTER_COLORS`: пастельные на кремовом фоне
   дают контраст ниже 3:1 и не проходят даже для крупного текста.
5. **Бургер и стрелки слайдера** включаются классом `.js`, который ставит inline-скрипт
   в `<head>` (до первого кадра, без сдвига шапки — CLS 0). Без JS навигация видна
   целиком, слайдер листается свайпом.
6. **Карточка «Цифры» на хабе** — CTA-ссылка `<a href="/cifry/" data-modal-open>`:
   с JS клик открывает модалку, без JS — обычная ссылка на `/cifry/`.
7. **Форма подписки** — без бэкенда: submit открывает почтовый клиент (mailto).
8. **`--accent-purple-dark: #7a3fa8`** в `theme.css` — добавленный токен (тёмная пара
   к `accentPurple`), иначе `#A66DD4` на белом даёт 3.65:1.
9. **Логотип**: `main-logo-splash.webp`/`main-logo.jpg` из ТЗ не существуют на диске
   (удалены волной 2026-11-09) — используется `assets/images/logos/main-logo.png`
   (сжат в webp 360 px; OG-обложка 1200×630 собрана на фирменном градиенте).

## Картинки и вес страниц (правила 2026-12-04)

Кто что грузит после волны оптимизации:

| Потребитель | Формат | Где лежит |
|---|---|---|
| Видимые обложки карточек категорий | `.webp` (двойник мастера 1200×630, q82) | `src/assets/og/og-*.webp` |
| `og:image` / `twitter:image` статей | `.jpg` с заголовком на плашке | `src/assets/ogt/og-*.jpg` |
| Каталог `/raskraski/` (карточка ~160px) | превью `.webp` 320×320 | `src/assets/raskraski/preview/` |
| Страницы раскрасок, канвас, печать А4 | полноразмерные `.webp` 1024×1024 | `src/assets/raskraski/` |
| Hero-лого лендингов игр | `.webp` 512×512 (HTML-атрибуты те же) | `src/assets/games/` |

Правила для новых картинок:

1. Новая обложка статьи: мастер `og-*.jpg` (1200×630) в `src/assets/og/` + сразу
   webp-двойник (ffmpeg: `ffmpeg -i og-x.jpg -c:v libwebp -quality 82 og-x.webp`).
   Если есть ogt-пара, jpg-мастер в dist не попадает — он нужен только для
   пересжатия webp. Видимые `<img>` в категориях — всегда webp-двойник.
2. `og:image:width/height` в метах = фактические размеры файла (все обложки 1200×630).
3. Квадратный лого игры внутри статьи — модификатор `article-figure--logo`
   (кап 512px, по центру, как `--portrait`), не на всю колонку.
4. Превью раскрасок пересоздаются при смене картинок:
   `ffmpeg -i m.webp -vf scale=320:320 -c:v libwebp -quality 85 preview/m.webp`.
5. Сборка вырезает HTML-комментарии (маскируя `script/pre/textarea` — JSON-LD и
   стихи `pre-line` не трогаются; служебные токены остаются для проверки 5.2b).
6. Hero-медиа лендингов игр — класс `.game-hero` / `.game-hero--logo` (центрирование,
   `radius-lg`, тёплая тень); hex-цвета в CSS страниц — только через `theme.css`.

## IndexNow (переобход после деплоя)

`node scripts/indexnow.mjs /poleznoe/new-article/` или `--file <список>` (по одному
URL на строку), `--dry-run` — показать без отправки. Ключ берётся из
`src/root/<32hex>.txt`, POST на `api.indexnow.org`. Отправлять только открытые
индексируемые страницы после деплоя; консолидированные дубли и скрытые экраны —
никогда (см. `CONSOLIDATED` и `docs/articles-for-indexing.txt`).

## Подкатегории раздела «Полезное» (2026-12-01)

Раздел поделен на пять тематических страниц-категорий. Хаб `/poleznoe/` — каталог
категорий (карточки + «Раскраски»), каждая категория ведёт на свои статьи, а
каждая статья раздела доступна переходом по сайту (решение владельца 2026-12-01;
прежний режим «скрытых статей без ссылок» отменён). Ссылки ведут только на
категории — прямые ссылки на статьи из шапки/подвала не добавляются.

| Категория | Файл |
|---|---|
| `/poleznoe/chtenie/` — «Учимся читать» (6 статей) | `src/pages/poleznoe/chtenie.html` |
| `/poleznoe/bukvy/` — «Буквы: учим и запоминаем» (5 статей) | `src/pages/poleznoe/bukvy.html` |
| `/poleznoe/rech/` — «Развитие речи и мотивация» (4 статьи) | `src/pages/poleznoe/rech.html` |
| `/poleznoe/anglijskij/` — «Английский язык» (4 статьи) | `src/pages/poleznoe/anglijskij.html` |
| `/poleznoe/zanyatiya/` — «Игры, занятия и школа» (7 статей) | `src/pages/poleznoe/zanyatiya.html` |

Правила для новых статей «Полезного»:

1. Файл добавляется в `PAGES` (`scripts/build.mjs`) — реклама (горизонтальные баннеры
   и боковая пара) на страницах `/poleznoe/*` ставится билдом автоматически, токен
   `<!--AD_SLOT-->` в категориях не нужен.
2. Статья включается в карточный список своей категории и в JSON-LD ItemList
   категории; у категории в конце есть блок «Другие категории».
3. В `sitemap.xml` страница попадает автоматически (все `PAGES`, кроме `/play/`
   и консолидированных дублей, см. ниже).
4. После деплоя URL можно отправить в IndexNow (`src/root/` — ключевые файлы),
   чтобы Яндекс и Bing узнали о странице быстрее.

## Консолидация дублей тем (`CONSOLIDATED`)

Проблема (аудит 2026-11-27): «скрытые» страницы экранов (`/bubbles/`, `/study/` …) и
статей (`/tverdye-myagkie-soglasnye-glasnye-zvuki/` …) повторяли темы открытых разделов
`/igry/` и `/poleznoe/`. Два self-canonical URL на один запрос делили сигналы, и ни один
не выигрывал.

Решение владельца: **побеждают открытые страницы** `/igry/` и `/poleznoe/`. Карта
`CONSOLIDATED` в `scripts/build.mjs` перечисляет пары «дубль → победитель». Для дубля
сборка:

- меняет `canonical` на URL победителя;
- добавляет `<meta name="robots" content="noindex, follow">`;
- исключает его из `sitemap.xml` (фильтр `INDEXED`);
- оставляет саму страницу доступной по прямой ссылке — старые внешние ссылки не ломаются.

Проверка `5.4e` в конце сборки валидирует каждую пару: дубль и победитель существуют,
canonical и noindex на месте, дубля нет в sitemap, цепочек (`A → B → C`) нет.

Правила:

1. **Победитель не может сам быть дублем** — иначе получится цепочка canonical.
2. Пара добавляется только когда у победителя есть сопоставимый по глубине текст.
   `/kubiki-zaytseva-kak-zanimatsya-doma/` консолидирован 2026-12-01: текст (754 слова)
   слит в открытую `/poleznoe/kubiki-zayceva-doma/`.
3. Консолидированный URL **не отправлять** в IndexNow/Вебмастер: переобход нужен
   победителю. Актуальный список — `docs/articles-for-indexing.txt`.


## Проверки

Сводка по пунктам ТЗ — в `VERIFICATION.md`; машинные отчёты —
`dist/build-report.json`, `lighthouse/*.json`.
