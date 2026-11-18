# VERIFICATION — витрина «Буквоша»

Дата: 2026-11-18. Сборка: `showcase/dist` (npm run build, exit 0).

| # | Пункт ТЗ | Результат |
|---|---|---|
| 1 | Сборка без ошибок, exit 0 | ✅ `npm run build` (node scripts/build.mjs) — exit 0, «Проверки: OK». Зависимости не нужны (zero-dep Node ≥ 18) |
| 2 | HTML-валидация (html-validate) | ✅ `html-validate.mjs` на 5 страницах — **0 ошибок**, exit 0 (почищены void-style self-closing и inline-стили) |
| 3 | SEO-чек по собранному HTML | ✅ машинная проверка в build-скрипте: на `/`, `/bukvosha/`, `/cifry/`, `/about/` — title (≤65 симв.), meta description (140–160), один `<h1>`, canonical, og:*, twitter:card, JSON-LD, `lang="ru"` (отчёт: `dist/build-report.json` → pages). Проверено также grep-ом по `dist/` |
| 4 | robots.txt / sitemap.xml | ✅ `dist/robots.txt` — `Disallow: /play/` + `Sitemap:`; `dist/sitemap.xml` — ровно 4 URL (`/`, `/bukvosha/`, `/cifry/`, `/about/`), `/play/` отсутствует (проверяется сборкой, exit 1 при нарушении) |
| 5 | Lighthouse (mobile) | ✅ **hub: Performance 100, SEO 100, Best Practices 100, Accessibility 100**; **bukvosha: все четыре = 100**. LCP 1.1 с (hub), 1.1 с (bukvosha); CLS 0; TBT 0–20 мс. Отчёты: `lighthouse/hub.json`, `lighthouse/bukvosha.json` (слим; Lighthouse 13.6, `--only-categories=performance,seo,best-practices,accessibility`, headless Chrome, дефолтная mobile-эмуляция). Аксессибилити/SEO/BP дополнительно подтверждены встроенным аудитом браузера на всех 4 страницах = 1.0 |
| 6 | CLS ≤ 0.1, LCP ≤ 2.5 с, JS ≤ 100 КБ gzip | ✅ CLS 0; LCP 1.1–1.3 с; JS — **1.59 КБ gzip** на страницу (замер build-скриптом через zlib.gzipSync). Изображения: logo 31 КБ, скриншоты 11–40 КБ (webp) |
| 7 | Модалка «Цифры» | ✅ проверено в браузере: открывается кликом по карточке (`data-modal-open`), `role="dialog"` + `aria-modal="true"`, фокус уходит в диалог; фокус-трап (Tab с последнего → на первый, 2 фокусируемых); Esc закрывает и возвращает фокус на триггер; клик по фону закрывает; `body.overflow` восстанавливается. Без JS карточка ведёт на `/cifry/` (progressive enhancement) |
| 8 | Адаптив 320/568/768/1024/1440 | ✅ все 4 страницы на 5 ширинах: `scrollWidth − clientWidth = 0` (нет горизонтального скролла); скриншоты сняты (hub на всех 5, bukvosha/cifry/play/about на крайних) — текст не обрезан, сетка перестраивается: 1→2 колонки (≥768), 3 колонки benefits (≥1024) |
| 9 | Консоль: 0 ошибок, 0 4xx | ✅ на всех 5 страницах (вкл. `/play/bukvosha/`) — 0 предупреждений/ошибок консоли, 0 HTTP 4xx/5xx; favicon есть (`dist/img/favicon.png`) |
| 10 | Внутренние ссылки резолвятся | ✅ краулер в build-скрипте обходит все HTML из `dist/`, проверяет каждый `href`/`src` (кроме внешних/mailto): «Проверки: OK». Все якоря (`/about/#privacy`) резолвятся |

Дополнительно:

- **Слово-минимумы ТЗ:** `/` — 826 слов (норма 800–1200); `/bukvosha/` — 474 (300–500); `/cifry/` — 409 (250–400, чуть выше — нормально); `/about/` — 448 (300–500).
- **Контраст:** провал `color-contrast` на хабе (фиолетовая CTA 3.65:1) найден Lighthouse и исправлен токеном `--accent-purple-dark` → все страницы 1.0 по a11y.
- **noindex:** `/play/bukvosha/` — `noindex, nofollow` (проверяется сборкой), не в sitemap, закрыт в robots.txt.
- **Консоль фокус-видимая:** `:focus-visible` — 3px `accentBlue`, как в приложении.
- **prefers-reduced-motion** уважается (отключение transform/transition).
