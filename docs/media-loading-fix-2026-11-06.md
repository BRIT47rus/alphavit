# Долгая загрузка изображений и видео — отчёт (2026-11-06)

Симптом: изображения и видео грузятся долго — на их месте «пустоты» (картинки) и чёрные прямоугольники (видео), особенно на мобильном вебе в iframe Яндекса. Оба трека из ТЗ выполнены: expo-image с плейсхолдером/transition/priority + постеры/состояние загрузки/ошибки видео. Логика экранов не переписывалась.

---

## Трек 1 — Изображения: expo-image

### 1.1. Установка

- `npx.cmd expo install expo-image` → **expo-image ~57.0.5** (SDK 57-совместимая). Соседние пакеты не подняты (git diff по package.json — только `+expo-image`); в `app.json` expo-install добавил плагин `expo-image`.
- API подтверждено по типам установленного пакета: `contentFit`, `placeholder` (строка-цвет допустим), `transition` (число = cross-dissolve), `priority` ('low'|'normal'|'high'), статик `Image.prefetch(urls, cachePolicy)`.

### 1.2. Таблица миграции «файл → было (Image RN) → стало»

Обозначения: PH = плейсхолдер `APP_THEME.surfaceMuted` (в mosaic — `mosaicCellFill`); T = transition, мс; P = priority (проп не передавался = дефолт ~normal).

| Файл | Место | contentFit | PH | T | P | Комментарий |
|---|---|---|---|---|---|---|
| `src/app/index.tsx` | GameButton логотип ×12 | cover | ✔ | 200 (0 при reduceMotion) | high | подложка цвета кнопки видна сразу |
| | CategoryButton логотип ×4 | cover | ✔ | 200/0 | high | |
| | шапка main-logo-splash.webp | contain | ✔ | 200 | high | |
| | 🎬 кнопка шапки + модалка ×2 | cover | ✔ | 200 | high | |
| | ⚙️ шапка | cover | ✔ | 200 | high | |
| | BackgroundDecor (облако/солнце/звёзды) | contain | — | **0** | low | внутри Reanimated-контейнеров, ведущих opacity/движение |
| `components/study/DisplayCard.tsx` | картинка слова на карточке | contain | ✔ | **0** | normal | родительский Animated.View ведёт imageOpacity |
| `src/app/missing-letter.tsx` | картинка в карточке-рамке | contain | ✔ | 200 | normal | breathing = scale на рамке, конфликтов нет |
| `src/app/word-album.tsx` | empty-стейт альбома | contain | ✔ | **0** | low | внутри FadeIn |
| | сетка карточек собранных слов | contain | ✔ | 200 | low | |
| `src/app/trophies.tsx` | иконка альбома (блок + кнопка) | contain | ✔ | 200 | high | |
| | 🎬 «Получить» | contain | ✔ | 200 | high | |
| | empty-trophies / empty-records баннер | contain | ✔ | **0** | low | внутри FadeIn |
| `src/app/snake.tsx` | облака декор ×2 | contain | — | **0** | low | внутри Animated.View (translate) |
| | силуэт слова на холсте (opacity .08) | contain | — | **0** | low | «дыры» на 8 % не видно |
| | подсказка-картинка слова в углу | cover | ✔ | **0** | low | источник меняется каждый раунд — сразу подложка, без вспышки фады |
| | летящая звезда из карточки победы | contain | — | **0** | normal | flyStyle ведёт opacity |
| `src/app/mosaic.tsx` | подложка-призрак холста | **fill** (=stretch) | ✔ (mosaicCellFill) | **0** | high | `SvgImage` с clipPath НЕ заменялся |
| | карточка победы | cover | ✔ | 200 | normal | |
| `src/app/zaitsev-cubes.tsx` | карточка слова / карточка победы | cover | ✔ | 200 | normal | |
| `src/app/trace-letter.tsx` | картинка отгадки на обороте | contain | ✔ | **0** | normal | карточка появляется пружиной (reveal-анимация) |
| `src/app/build-word.tsx` | летящая звезда | contain | — | **0** | normal | |
| `src/app/build-sentence.tsx` | летящая звезда | contain | — | **0** | normal | |
| `src/app/parents.tsx` | иконка альбома в заголовке | contain | ✔ | 200 | high | |
| `src/app/parent-zone.tsx` | PIN-звезда 76 px | contain | ✔ | 200 | normal | |
| | иконка «Открыть альбом» | contain | ✔ | 200 | high | |
| `components/CelebrateIcon.tsx` | праздничная картинка модалок | contain | — | **0** | normal | Reanimated ведёт opacity (pop/bounce) |
| `components/weather/WeatherParticle.tsx` | погодные стикеры (~30 точек) | contain | — | **0** | normal | движение ведёт родитель |
| `components/bubbles/WeatherLayer.tsx` | молния storm (LightningBolt) | contain | — | **0** | normal | гаснет со вспышкой слоя |
| `components/MusicButton.tsx` | 🎵 вкл/выкл ×2 | contain | — | **0** | high | swap иконки мгновенный (решение волны 3) |
| `components/snake/SnakeWinCard.tsx` | картинка на карточке победы | contain | ✔ | **0** | normal | карточка въезжает Reanimated-трансформом |

Сумма: **39 `<Image>`** в 18 файлах. Замены точечные: `resizeMode="cover|contain|stretch"` → `contentFit="cover|contain|fill"`; `style`, `accessibilityLabel`, `accessible` остались как есть (expo-image расширяет ViewProps; `accessibilityIgnoresInvertColors` пробрасывается — проверено tsc). a11y-метки в DOM не потерялись (живой прогон: aria-label «Буква А» на ячейке на месте).

- Blurhash НЕ делался (ТЗ допускало цветной плейсхолдер — выбран); `scripts/gen-blurhash.js` не создавался — цветные PH убирают «дыру» уже сейчас.

### 1.5. Предзагрузка критичных ассетов

- `src/utils/imagePrefetch.ts` (**новый**): 12 игровых логотипов + 4 категории + main-logo-splash резолвятся через `Asset.fromModule(...).downloadAsync()` (expo-asset) и грузятся в кэш expo-image через `Image.prefetch(urls, 'disk')`. Ошибки глотаются.
- Вызов — `src/app/_layout.tsx`, эффект `[booted]`, **параллельно с `markGameReady()`**, ничего не ждёт; `router.prefetch`-лесенка не тронута (дополнение, не замена).
- Почему не `Image.prefetch(require)`: API принимает только URL-строки, поэтому урлы получаются через expo-asset (native → файл бандла, web → URL под `dist/assets`).

### 1.6. Что НЕ тронуто и почему

| Место | Причина |
|---|---|
| `mosaic.tsx` `Image as SvgImage` (react-native-svg, PieceFace) | пазловая форма через `clipPath`; expo-image не умеет обрезку по SVG-path — не заменяем |
| `trace-letter.tsx` RN-Image из react-native-svg (штампы) | SVG-система рисовалки, не растровый `<Image>` |
| `components/study/Confetti.tsx` `Animated.Image` | счётчиком владеет RN `Animated` (native driver); компаньона expo-image для Animated нет |
| `bubbles` `EffectsLayer` (RN Animated-частицы, буква-призрак) | в ТЗ не в списке трека 1, весь на Animated |
| `theme.ts` | новые hex-токены не потребовались — плейсхолдеры = существующие `surfaceMuted`/`mosaicCellFill` |
| `router.prefetch`, `+html.tsx`, музыкальный движок, cloudSave, Yandex SDK, GameplayAPI | вне задачи по ограничениям ТЗ |

---

## Трек 2 — Видео: постер, загрузка, ошибки

### 2.1. Постеры — как решён «poster в SDK 57»

**Открытие: expo-video ~57.0.5 постера не имеет.** Прошёлся по файлам пакета: `node_modules/expo-video/build/**` не содержит ни `poster`, ни `usePoster`, ни `posterSource` (пропы появились в более поздних версиях). По ТЗ применён запасной вариант БЕЗ апгрейда пакета:

- `src/components/video/VideoWithPoster.tsx` (**новый**): обёртка вокруг `VideoView` — поверх рисуется статичный expo-image-постер, снимается по `player.addListener('statusChange')` → `'readyToPlay'`.
- Постеры сгенерированы `scripts/gen-video-posters.js` (**новый**; ffmpeg 9.0.2 в PATH, вызов через `child_process`, внешних npm-зависимостей нет): первый кадр mp4 → **webp 512 px, q78**, `force_original_aspect_ratio=decrease`. Поддержка `--force` и skip существующих.
  - 33 буквенных → `assets/videos/posters/<slug>.webp` (9–19 КБ каждый);
  - 5 подключённых событийных → `assets/images/events/posters/<slug>.webp` (21–30 КБ каждый);
  - суммарно **591 КБ**.
- Неподключённые события (`loading`, `play-with-ball`, `question`, `think`) не постерятся — их `require` в бандле нет (та же логика «не заводить мёртвые ассеты», что и в `video-sources.md`).
- Карта — `src/utils/videoPosters.ts` (**новый**): `VIDEO_POSTERS` (38 ключей; slug'и = имена файлов из `VIDEO_MAP` и events), `posterForLetter(letter)` (зеркало VIDEO_MAP: А→a … Я→ya), `EVENT_POSTERS` (welcome = hello-video, magik, success, sad, wink). Тест `videoPosters.test.ts` (в комплекте) проверяет: все 33 буквы `VIDEO_MAP` имеют постер, 5 событий на месте, в карте ровно 38 ключей.

| Вес | Было | Стало |
|---|---|---|
| assets/videos/*.mp4 (33 буквенных) | 12.7 МБ | **без изменений** — сжатие не в задаче (гейт `video-sources.md`) |
| assets/videos/posters/*.webp | — | 33 файла, 9–19 КБ |
| assets/images/events/posters/*.webp | — | 5 файлов, 21–30 КБ |

### 2.2. Состояние загрузки и ошибки

- В `VideoWithPoster`: статус через `useState` с каноническим React-паттерном «adjust state during render» (синк при смене плеера — `useVideoPlayer` пересоздаёт плеер на каждый новый источник) + подписка `statusChange` с `sub.remove()` в cleanup. Пока `status !== 'readyToPlay'` — постер виден (грузится мгновенно: webp 9–30 КБ); при `readyToPlay` оверлей снимается — «чёрного прямоугольника» не наступает.
- При `status === 'error'`: постер остаётся на месте (видео не появляется), ошибка уходит в `reportError` (`utils/errors.ts`, severity `warning`, context `context: 'video'`). Чёрный прямоугольник не остаётся никогда.
- Подход «сначала плейсхолдер-цвет, если постер не скачался» встроен в сам постер (`placeholder={APP_THEME.surfaceMuted}`, `transition=0`).

### 2.3. Где подключён (7 точек)

| Экран | Видео | Постер |
|---|---|---|
| `study.tsx` — флип ячейки | `cellPlayer` (33 буквенных) | `posterForLetter(letter)` через `LetterCell` |
| `components/study/LetterCell.tsx` | тот же player внутри ячейки | то же самое (обёртка) |
| `components/study/ExpandedVideo.tsx` | `expandedPlayer` на весь экран | `poster` — новый проп |
| `study.tsx` welcome / `match3.tsx` welcome | `hello-video` / `magik` | `EVENT_POSTERS.welcome` / `.magik` |
| `game.tsx` реакции | `success` / `sad` | `.success` / `.sad` |
| `missing-letter.tsx` реакции | `success` / `sad` | `.success` / `.sad` |
| `trace-letter.tsx` wink | `wink` | `.wink` |

### 2.4. reduceMotion и автоплей

- По ТЗ обследовано: trace-letter — у wink уже стоял гейт `canSubmit && !reduceMotion` (не тронут). **study welcome и match3 welcome теперь тоже не монтируются при reduceMotion**: `showWelcomeVideo = welcomeVisible && !reduceMotion` (и в рендере, и в null-источнике плеера). Это декоративные кружки — тот же прецедент, что wink.
- **Видео-реакции `success`/`sad` (game, missing-letter) при reduceMotion монтируются как раньше** — это содержательный фидбек об ответе, а не анимация; «не показывать вообще» убрало бы смысл реакции. Легко гейтнуть той же одной строкой — решение за владельцем (ответ занесён в отчёт).
- `muted` + `loop` + `play()` — не тронуты (welcome по-прежнему играется через play() в 100 мс-эффекте).

### 2.5. Нативная приёмка

**Не выполнена** (см. «Не проверено живьём»).

---

## Замеры бандла

`npx.cmd expo export --platform web`; каждый замер — полная чистая сборка (baseline получен пересборкой HEAD через временный `git stash push -u` + восстановление).

| Чанк (KB raw / KB gzip) | Было (HEAD) | Стало | Δ |
|---|---|---|---|
| `entry-*.js` | 1063 / 281 | 1063 / 281 | **0** — entry не раздулся |
| `__common-*.js` (общее, в т.ч. runtime expo-image) | 1543 / 321 | 1593 / 336 | **+50 raw / +15 gzip** — runtime expo-image + карта постеров (38 require) |
| `index-*.js` (чанк меню) | 50 | 47 | **−3** |
| все js (сумма 21 чанка) | 3303 | 3352 | +49 raw (+1.5 %) |

Постеры в dist: **38/38 webp** (`dist/assets/.../posters/*.webp`). expo-image не тянулся в entry — импорты живут в код-сплиттенных экранах, runtime ушёл в `__common`. Постеры — 591 КБ ленивых ассетов рядом с mp4, не в JS.

---

## Проверки (после каждого трека и в конце)

| Проверка | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | **0 ошибок** — после каждого блока правок и финально |
| `npm.cmd run lint` | **0 ошибок / 36 warnings = baseline** (по ходу было 42: 5× unused `type VideoPlayer` в экранах + 1 `setState-in-effect` в VideoWithPoster; все 6 устранены, не заглушены) |
| `npm.cmd run check` (tsc + check-env) | **exit 0** (2 известных warning окружения вне задачи: сироты slogi, cmd AutoRun) |
| `npm.cmd test` (jest) | **12/12 suites, 78/78 тестов** (+1 сьют `videoPosters.test.ts`, 3 теста) |
| `npx.cmd expo export --platform web` | **exit 0**; в dist 38 постеров, 0 битых запросов по Network (`responseStatus < 400` нет) |
| grep `Image` из `react-native` в изменённых файлах | **0** (все 39 точек импортируют expo-image) |
| Живой прогон | см. ниже |

### Живой веб-прогон (dist + `expo serve` на 8099 + Chrome: `performance.getEntriesByType('resource')`, screenshots, console)

- **Меню `/`:** шапка-лого + 12 логотипов игр + 4 категории + 🎬/⚙️/🎵 и декор — все картинки появились; 79 ресурсов, «битых» 0. По `startTime` игровые/категорийные логотипы и шапка стартуют раньше декора фона (t≈3339–3342 против 3381) — виден порядок старта загрузки (priority-подсказка). Модалка «С возвращением!» — картинка 🎬 в кнопке через expo-image.
- **`/study`:** сетка 33 букв + карточка «Арбуз» — без «дыр»; тап по «А» — флип в видео (608×608, `readyState 4`), **постер a.webp запрошен** и держал первый кадр до готовности видео. Сетка, карточка, шапка — чисто.
- **`/match3`:** welcome-видео `magik` — постер запрошен (2 записи), кружок сыграл и погас по таймеру; поле картинок без пустот.
- **`/missing-letter`:** карточка-рамка «КО_ТМЁР» с картинкой видна сразу, a11y-label на месте (expo-image мапит aria-label/alt на web).
- **`/trace-letter`:** экран загрузился чисто; wink-видео появляется только после начала черчения (`canSubmit`) — синтетически не кликнуть, в «Не проверено».
- **`/mosaic`:** SvgImage/`clipPath` целы (4 `clipPath` в DOM при 2×2), лоток/призрак — без сдвигов (значит, подмену не задали).
- **`/trophies`, `/word-album`:** иконки (ui-album/ui-video/empty-trophies/empty-album) — все ресурсы загружены, сетки/стейты без пустот.
- **Консоль: 0 ошибок** expo-image/expo-video, 0 deprecated-предупреждений о `resizeMode`/`pointerEvents`; только известный «useNativeDriver is not supported» (допустимо по ТЗ).

### Не проверено живьём (честно)

1. **Натив (Android/эмулятор)** — `npx.cmd expo run:android` не выполнялся: на этой машине известная проблема `HKLM ...\Command Processor\AutoRun = chcp 1251` ломает нативный пайплайн (правка реестра требует админа); `npm.cmd run check:android` диагностирует этот warning. Требуется приёмка владельцем на устройстве: тап по букве (постер → видео), welcome-hello, реакции success/sad, wink.
2. **wink в trace-letter с постером** — видео монтируется только после достаточного черчения (`canSubmit`); синтетическая рука не рисует пути (PanResponder на synthetic PointerEvent — известно из ТЗ mosaic). Проверить вручную: ≥1 штрих — wink-постер с первого кадра.
3. **Молния storm в bubbles** — погода редкая, живой показ не поймали; изменение ограничено одним `<Image>`, SVG-слой вспышек не тронут.
4. **reduceMotion живьём** — гейт welcome-кружков скопирован с работающего приёма trace-letter; в live-режим включить «Уменьшить движение» и убедиться, что кружок не появляется, а реакции показываются.
5. **Окружение Яндекса** — прогон шёл через `expo serve` (не в iframe/домене Яндекса): Game Ready падает в fallback-ветку (как и на любом локальном запуске); в реальном iframe не проверяли — нет окружения.

## Открытые вопросы / что осталось

1. **Blurhash** — выбран цветной плейсхолдер (право ТЗ). Если для медленных сетей захочется размытых превью — отдельная волна: у установленного пакета есть `Image.generateBlurhashAsync` (без sharp в dependencies).
2. **`Animated.Image` в Confetti** — остался RN-овским; если конфетти решат перевести на Reanimated — станет возможна и expo-image.
3. **Двойной fade у декора** — у картинок, живущих внутри анимированных контейнеров (`BackgroundDecor`, WeatherParticle, молния, летящие звёзды), `transition={0}` осознанно: их opacity ведёт родитель. Если захочется плавного появления — только вместе с паузой родительской анимации, иначе мигание (сейчас не рекомендую).
4. **`#boot-splash` не тронут** — он до React и не содержит `<Image>`.
5. **Постеры 4 неподключённых событий** (`loading`, `play-with-ball`, `question`, `think`) не генерировались; если владелец их включит — добавить их в `EVENT_VIDEOS` скрипта и в `VIDEO_POSTERS`.

## Команды проверок (итоговые, exit-codes)

```bash
node node_modules\typescript\bin\tsc --noEmit --pretty false   # exit 0
npm.cmd run lint                                              # 0 ошибок / 36 warnings (baseline), exit 1 из-за warnings (как было до задачи)
npm.cmd run check                                            # exit 0
npm.cmd test                                                 # 12/12 suites, 78/78 tests (сами сьюты PASS; обёртка npm.cmd вернула exit 1 — артефакт консоли хоста, прямой вызов jest.js — exit 0)
npx.cmd expo export --platform web                            # exit 0
npx.cmd expo serve --port 8099                                # живой прогон (фоново)
node scripts/gen-video-posters.js                             # перегенерация постеров (ffmpeg в PATH)
```

---

## Файлы задачи

**Новые:** `src/components/video/VideoWithPoster.tsx`, `src/utils/videoPosters.ts` (+ `videoPosters.test.ts`), `src/utils/imagePrefetch.ts`, `scripts/gen-video-posters.js`, `assets/videos/posters/*` (33), `assets/images/events/posters/*` (5).

**Изменённые** (39 `<Image>` в 18 файлах + 7 VideoView-точек + `_layout`): `src/app/{index,study,missing-letter,word-album,trophies,snake,parents,parent-zone,mosaic,zaitsev-cubes,trace-letter,build-word,build-sentence,game,match3}.tsx`, `src/app/_layout.tsx`, `src/components/{CelebrateIcon,MusicButton}.tsx`, `src/components/study/{DisplayCard,LetterCell,ExpandedVideo}.tsx`, `src/components/weather/WeatherParticle.tsx`, `src/components/bubbles/WeatherLayer.tsx`, `src/components/snake/SnakeWinCard.tsx`, `app.json` (+плагин expo-image), `package.json`/`package-lock.json` (только expo-image).

**Не тронуты (осознанно):** см. 1.6 — mosaic SvgImage, trace-letter штампы, Confetti Animated.Image, EffectsLayer bubbles, theme.ts (новых hex не потребовалось), router.prefetch/+html.tsx/музыкальный движок/cloudSave/Yandex SDK.
