# Витрина «Буквоша» (showcase)

SEO-оптимизированный статический сайт-витрина детских игр: **«Буквоша»** (игра-азбука,
готова) и **«Цифры»** (в разработке). Живёт отдельно от Expo-игры и **не** входит
в её бандл — ноль влияния на `npx expo export`.

## Стек и обоснование

**Чистый HTML + CSS + ~3 КБ vanilla JS, zero-dependency Node-сборка** (допустимая
альтернатива Astro из ТЗ). Почему не Astro: сайт — 4 статические страницы +
1 noindex-плеер; Astro дал бы те же 0 КБ JS, но добавил бы вторую тулчейн-сборку
в репо, где окружение ограничено (нет `bun`, PowerShell-политика, только `npx.cmd`,
внешние `npx`-пакеты подтягиваются неустойчиво). Плюс полный ручной контроль
над мета-тегами в статике (известная проблема SSG-мета у Expo Router —
`docs/seo-2026-11-13.md`, п. 8). Итог: **JS на страницу 1.59 КБ gzip**,
LCP 1.1–1.3 с, все категории Lighthouse = 100.

## Структура

```
showcase/
├── package.json            # npm run build / npm run serve
├── src/
│   ├── config.mjs          # ← GAME_URL, SITE_URL, SLOGAN, контакты (ЕДИНСТВЕННОЕ место настроек)
│   ├── pages/              # 5 HTML-страниц (index, bukvosha, cifry, about, play-bukvosha)
│   ├── styles/theme.css    # токены темы — синхронизированы с src/utils/theme.ts (дата в шапке)
│   ├── styles/main.css     # раскладка/компоненты
│   ├── scripts/main.js     # модалка «Цифры» + форма подписки (mailto)
│   └── assets/             # logo-360.webp, og-cover.jpg, favicon.png, screenshot-1..3.webp
├── scripts/build.mjs       # сборка + генерация robots/sitemap + SEO-чек + краулер ссылок
├── scripts/serve.mjs       # локальный предпросмотр (http://localhost:4321/)
├── lighthouse/             # слим-отчёты Lighthouse (hub.json, bukvosha.json)
├── dist/                   # собранный сайт (результат npm run build)
├── VERIFICATION.md         # отчёт по проверкам 1–10 из ТЗ
└── README.md
```

## Сборка и предпросмотр

```bash
cd showcase
npm run build      # node scripts/build.mjs → dist/, проверки, exit 1 при ошибке
npm run serve      # http://localhost:4321/
```

Сборка не требует установки зависимостей (`package.json` без dependencies).
Для `npm run serve` тоже. Node ≥ 18.

## Где что менять

| Что | Где |
|---|---|
| Домен витрины | `src/config.mjs` → `SITE_URL` (сейчас плейсхолдер `https://bukvosha.example`) |
| Ссылка на игру в Яндекс Играх | `src/config.mjs` → `GAME_URL` (пусто → кнопка «Играть» ведёт на noindex-заглушку `/play/bukvosha/`) |
| Контакты, Telegram | `src/config.mjs` → `CONTACT_EMAIL`, `CONTACT_TELEGRAM` (пустые) |
| Токены темы | `src/styles/theme.css` (комментарий синхронизации с `src/utils/theme.ts`) |
| Контент страниц | `src/pages/*.html` (обычный HTML, без шаблонизатора) |
| Слоган | `src/config.mjs` → `SLOGAN` **и** шапки/футеры страниц (продублирован в HTML) |

`GAME_URL` после заполнения: кнопка «Играть» на `/bukvosha/` становится внешней
ссылкой (`target="_blank" rel="noopener"`), а `/play/bukvosha/` превращается
в мгновенный редирект (meta refresh).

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
Плеер `/play/bukvosha/` — noindex (мета `robots: noindex, nofollow` +
`Disallow: /play/` в robots.txt) и существует, пока `GAME_URL` пуст.

## Отличия от ТЗ (осознанные)

1. **`config.mjs` вместо `config.ts`** — у витрины нет TS-тулчейна; контракт тот же.
2. **Скриншотов 3, а не 2–4 макс.** — сняты с реальной веб-сборки игры
   (меню, «Алфавит», «Собери слово»); «Шарики» не рендерится в headless-хроме.
3. **Форма подписки** — без бэкенда: submit открывает почтовый клиент
   (mailto), адрес нигде не хранится; в `about` есть блок-заглушка политики.
4. **Карточка «Цифры» на хабе** — `<a href="/cifry/" data-modal-open>`: с JS клик
   перехватывается и открывает модалку (по ТЗ), без JS — обычная ссылка на честную
   страницу `/cifry/` (лучше, чем мёртвая кнопка; внутренняя перелинковка сохранена).
5. **`--accent-purple-dark: #7a3fa8`** — добавленный токен (тёмная пара к
   `accentPurple` по образцу `accentBlueDark` из темы): `#A66DD4` на белом
   даёт 3.65:1, что валит Lighthouse a11y. Значения из `theme.ts` не тронуты.
6. **Логотип**: файлы `main-logo-splash.webp`/`main-logo.jpg` из ТЗ не существуют
   на диске (удалены волной 2026-11-09) — используется фактический
   `assets/images/logos/main-logo.png` (сжат в webp 360px = 31 КБ; OG-обложка
   1200×630 собрана на фирменном градиенте).

## Проверки

Сводка по пунктам 1–10 ТЗ — в `VERIFICATION.md`; машинные отчёты —
`dist/build-report.json`, `lighthouse/*.json`.
