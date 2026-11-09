# Webp-логотипы и webp-слова + main-logo.png на сплэш и в шапку (2026-11-09)

Владелец перевёл картинки на webp (имена те же):
- `assets/images/logos/` — **плоская папка**: 17 webp + **main-logo.png**
  (единственный PNG, 934 КБ); вложенная `logos/webp/` и старые jpg/png удалены;
- `assets/images/words/` — 79 файлов, **все webp** (jpg/jpeg удалены).

Код ссылался на старые пути → **экспорт падал**, jest-сьюты videoPosters/
voiceSequence падали на `Cannot find module '.../a1.jpg'` (tsc это НЕ ловит —
подтверждено ещё раз: tsc был зелёным на сломанных require).

## Коммиты

| Коммит | Что |
|---|---|
| `5683f77` | logos → webp (плоско) + main-logo.png в шапку меню, boot-splash, `public/` |
| `8ed3c6a` | words → webp: 201 require в 6 data-файлах |

## logos/: было → стало

| Было в коде | Стало | Заменено |
|---|---|---|
| `logos/webp/study.webp`, `bubbles-logo.webp`, `match3-logo.webp`, `game.webp`, `build-word.webp`, `build-sentence.webp`, `missing-letter-logo.webp`, `memory-logo.webp`, `trace-letter.webp`, `snake.webp`, `mosaic.webp`, `zaitsev.webp` (menuGames ×12, imagePrefetch ×12) | тот же имя, папка `logos/` | да, 24 require |
| `logos/webp/category-{study,play,read,trophies}.webp` (categoryIcons, imagePrefetch) | `logos/category-*.webp` | да, 8 (в т.ч. дубли в prefetch) |
| `logos/webp/main-logo-splash.webp` (index.tsx шапка, imagePrefetch MAIN_LOGO) | `logos/main-logo.png` | да |
| `/main-logo-splash.webp` (boot-splash img, +html.tsx) | `/main-logo.png` + копия в `public/main-logo.png` | да |

`trophies.webp` существует (40 КБ) — подключён (категория «Трофеи»).

## words/: было → стало

| Файл | require | Заменено |
|---|---|---|
| `alphabet.ts` | 73 `.jpg` + 6 `.jpeg` | 79 → `.webp` |
| `snakeWords.ts` | 30 + 4 | 34 |
| `traceLetter.ts` | 15 + 3 | 18 |
| `mosaicData.ts` | 15 + 3 | 18 |
| `missingLetterPuzzles.ts` | 19 + 2 | 21 |
| `zaitsevData.ts` | 31 | 31 |

Сверка с диском: **79/79 уникальных базовых имён существуют как .webp** —
покрытие полное, «не заменил» — пусто. Включая бывшие `.jpeg`
(`d1`, `g1`, `je1`, `e2`) и `sha1`.

## main-logo.png — применён

1. **Boot-splash** (`+html.tsx`): `img src="/main-logo.png"`; файл скопирован
   в `public/main-logo.png` (грузится до бандла). Старые
   `public/main-logo.jpg` / `public/main-logo-splash.webp` владелец уже удалил
   (незакоммиченные `D` — его волна).
2. **Шапка меню** (`index.tsx`): `require('.../logos/main-logo.png')` —
   стили/размеры/contentFit не тронуты.
3. **imagePrefetch MAIN_LOGO** — png, греется в стартовом минимуме.

**Не тронуто (отдельная задача):** нативные иконки/сплэш в `app.json`
(`icon.png`, `splash-icon.png`, `favicon.png`, `expo.icon/`) — main-logo там
не используется; замен — ноль.

## Сломанные require ДО правки (починены)

- `logos/webp/*.webp` — папка удалена владельцем → все require меню падали
  (экспорт был красный);
- `words/*.jpg|jpeg` — файлы удалены → 201 require падали;
- `/main-logo-splash.webp` в `+html.tsx` — public пуст → splash рисовал белую
  карточку без логотипа.

## Сироты / прочее

- **Сирот среди webp нет**: каждый файл logos/ и words/ используется кодом.
- **videoPosters** (`assets/videos/posters/*.webp`), `assets/images/ui/`
  ( MusicButton, иконки шапки — там свои jpg на диске и в коде — совпадают),
  `events/`, `weather/` — другие папки, не тронуты (в задачу не входят).
- 15 новых `assets/audio/actions/*.mp3` (владелец записывает пулы категорий) —
  не тронуты, подключение — отдельная задача.

## Проверки (exit-коды)

```bash
npx.cmd expo export --platform web                              # exit 0 (главная проверка require)
# dist: 79 webp-слов, 0 jpg/jpeg в words/logos; dist/main-logo.png есть;
# dist/index.html: boot-splash img src="/main-logo.png", упоминаний main-logo-splash нет
node node_modules\typescript\bin\tsc --noEmit --pretty false    # exit 0
node node_modules\jest\bin\jest.js --ci                         # 13 suites / 85 тестов, exit 0
npm.cmd run check                                               # exit 0
npm.cmd run lint                                                # 0 ошибок / 23 warnings (см. отчёт о загрузках)
```

## Живой прогон (dist + expo serve :8097, Chrome)

- **Стартовый splash**: логотип main-logo.png на белой карточке, прогресс-бар,
  точки, градиент — скриншот снят; снимается fade'ом (`boot-splash` удалён из
  DOM — проверено `getElementById` после загрузки).
- **Меню**: 12 webp-логотипов игр, 4 категории, шапка с main-logo.png — скриншоты;
  модалка ежедневной награды штатная, закрывается, после неё меню интерактивно.
- **Категория «Учимся»**: «Алфавит», «Найди букву», «Буква потерялась» (замок),
  «Обведи букву» (замок) — webp-логотипы чёткие.
- **/study**: сетка 33 букв, фильтры, карточка с 👇-подсказкой (онбординг).
- **/mosaic**: картинка слова загружена (`naturalWidth > 0`), битых img нет.
- **Network**: 0 ответов 4xx на ассеты (единственный «failed» — известный
  RNW-артефакт expo-image placeholder `<img src="rgba(...)">`, не файл).
- Скриншоты mosaics/snake/etc. после сворачивания окна браузера недоступны —
  DOM/Network-проверки сделаны evaluate'ом; визуальная приёмка остальных
  экранов за владельцем (механика одна: те же require, проверенные экспортом).

## Не проверено живьём (честно)

1. Натив (Android) — не запускался; webp поддерживается нативно (expo-image).
2. Варианты слов study кроме дефолтных (85 картинок проверены фактом экспорта
   и 79/79 имён на диске; поэкранного клика по каждому варианту не делалось).
3. iframe Яндекса — локальный сервер; CDN-заголовки платформы не измерялись.
