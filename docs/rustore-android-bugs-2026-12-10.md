# RuStore (Android) — заметки о возможных багах, 2026-12-10

**Для кого:** следующий агент / владелец, который продолжает баг-фикс Android-версии.
**Устройство:** Samsung SM-S901B (S22), `ru.alphabetkids.app` 1.0.3 (versionCode 7), adb, logcat.
**Статус:** список собран по живой проверке deep-link (`alphabetkids:///<route>`) и по чтению кода. Пункты помечены: **[вижу]** — воспроизведено на устройстве; **[код]** — нашёл в коде, на устройстве не проверял; **[гипотеза]** — подозрение, требует проверки.

---

## 1. Вылеты

**Контекст из PROJECT_STATE (запись «QA релизного APK 1.0.3(7)»):** владелец видит вылеты в играх (bubbles, memory/mosaic, build-word/sentence, snake/trainer/trace) и холодный бут-краш примерно в 1 из 10 стартов — тот же стек `[Worklets] Tried to synchronously call a Remote Function`. Мои проверки deep-link вылетов в играх не воспроизвели. Значит, краш зависит от реального сценария (касания, таймеры, фон/возврат), а не от открытия экрана. Корневая причина не найдена, нужна dev-сборка с символизированным стеком.

### 1.1 [вижу] `/skia-demo` падает с FATAL
- Лог: `FATAL EXCEPTION: main` → `[Worklets] Tried to synchronously call a Remote Function. Called "anonymous" on the UI Runtime.`
- Стек внутри Reanimated: `valueSetter` → `set` → `mutables` → `triggerUI`. То есть из JS-потока синхронно вызывается функция UI-рантайма (запись `.value` или `runOnUI`-подобный вызов внутри `withTiming`/`useFrameCallback`).
- Экран временный (`src/app/skia-demo.tsx`, комментарий: «удаляется в конце волны 6»). Скорее всего, его стоит убрать из сборки, а не чинить.
- **Важно:** та же ошибка может проявиться в боевых экранах, которые используют похожий паттерн. Пока не проверено.

### 1.2 [вижу] Остальные 30 экранов по deep-link не падают
Прогнаны: game, bubbles, match3, missing-letter, spot-it, word-album, build-word, build-sentence, zaitsev-cubes, letter-piano, words-trainer, words-play, memory, snake, mosaic, trace-letter, draw-letter, coloring, word-train, typewriter, trainer, trainer-hub, parent-zone, parents, trophies, wake-letter, journey. Вылетов нет (проверка «жив ли процесс» + FATAL в logcat). Не проверено: реальные касания, прогон раунда.

---

## 2. Визуал / адаптив

### 2.1 [вижу] Кнопка «Повторить» в «Найди букву» — белый квадрат
- `src/app/game.tsx`, стиль `headerRepeat` (~стр. 1244): нет `borderRadius` (есть только `backgroundColor` + `shadowSm`). Остальные круглые кнопки шапки (MusicButton и т.п.) — круглые.
- Скриншот с устройства: белый квадрат с иконкой 🔊 в центре верхней панели.

### 2.2 [вижу → исправлено в рабочей копии, не проверено на устройстве] Заголовок «Раскраски» рвётся по буквам
- `src/app/coloring.tsx`: `titleWrap` без `flex` → контейнер ужимается под текст; `ColoredWord` (`src/components/ColoredWord.tsx`) строит строку из отдельных `<Text>` на букву с `flexWrap: 'wrap'`. На Roboto (системный шрифт в native) слово не влезает — «и» уходит на вторую строку.
- Правка: `titleWrap: { flex: 1, … }`. **Не закоммичено.** Надо проверить на устройстве после следующей сборки.
- **Тот же риск** у других экранов с `ColoredWord` в шапке: `parents.tsx` («Настройки»), `word-album.tsx`, `trophies.tsx`, `index.tsx` (шапка «БУКВОША»). Проверить, нет ли перенос на узком экране.

### 2.3 [вижу] PIN-экран `/parents` — клавиатура на весь экран
- `src/app/parents.tsx` ~стр. 354–373: `TextInput` с `autoFocus` + `keyboardType="number-pad"`. На Samsung открывается полноэкранная клавиатура с панелью (стрелки, клипборд), которая закрывает всё. Возможно, стоит убрать `autoFocus` или проверить `windowSoftInputMode` (в манифесте `adjustResize`).
- Не отнесено к багу однозначно: зависит от настроек клавиатуры на устройстве.

### 2.4 [гипотеза] Ориентация на Android
- `AndroidManifest.xml`: `android:screenOrientation="unspecified"`, `configChanges` включает `orientation`.
- `src/utils/orientation.ts` (`useOrientationLock`) лочит телефоны в **landscape**, планшеты не трогает.
- Но в `AGENTS.md` (п. 17) есть портретные раскладки для телефона (`r.isMobilePhone && r.height > r.width`). Если лок срабатывает поздно или не срабатывает, портретные раскладки на Android будут ломаться. Проверить: поворот телефона в каждом экране, и что происходит с `useOrientationLock` при старте.

---

## 3. Изображения / картинки

### 3.1 [вижу] Glide шумит в логе: «Expected URL scheme 'http' or 'https'»
- Причина: `expo-image` получает `placeholder={APP_THEME.surfaceMuted}` (строку-цвет). Это 31 место в `src/` (`grep "placeholder={APP_THEME"`). Glide пытается трактовать строку как URL.
- Не падение, но пустая или сломанная подложка, и шум в логах. Исправляется заменой на `placeholder={{ backgroundColor: … }}` или отдельным `View`-фоном (нужно проверить API expo-image v57 — `docs/` / `https://docs.expo.dev/versions/v57.0.0/sdk/image/`).

### 3.2 [гипотеза] `PieceFace` в мозаике: `<SvgImage href={source}>`
- `src/components/mosaic/PieceFace.tsx`: `source: number` (результат `require`) передаётся в `react-native-svg` `Image href`. На native `href` ожидает URI/объект, число может не сработать.
- Не проверено: если картинки мозаики на Android пустые, это первое место.

### 3.3 [гипотеза] «картинки неверно встают»
- Общая причина, которую вы описывали, может быть той же, что 3.1 (placeholder) или зависеть от `resizeMode` / `contentFit` у `Image` из RN vs `expo-image`. Нужна конкретная страница и скриншот, чтобы не гадать.

---

## 4. Шрифты

### 4.1 [код] Nunito не применяется на native
- `PROJECT_STATE.md`: шрифты подключены через `expo-font` в `app.json` (android object-синтаксис), но глобального применения (`fontFamily` по умолчанию) нет. Native рендерит системный Roboto.
- Это, вероятно, причина части «ломается адаптив» (ширина текста другая, см. 2.2). Решение в PROJECT_STATE уже описано (тема `android:fontFamily` или точечное применение).

---

## 5. Проверено и отброшено
- **`Easing` из `react-native` внутри `withTiming` (Reanimated):** скриптом проверены все файлы с `react-native-reanimated` + `Easing` из `react-native`. Совпадений нет — `match3.tsx` и `missing-letter.tsx` используют `Easing` из `react-native` только в `Animated.timing` (это ок).
- **Логи SurfaceFlinger / HeatmapThread / MediaSessionService / Tethering / HiAd:** системный шум, не приложение.

---

## 6. Как воспроизвести (для следующего агента)
```
adb shell am start -a android.intent.action.VIEW -d "alphabetkids:///<route>" ru.alphabetkids.app
adb logcat -d -v brief | Select-String "FATAL|AndroidRuntime|ReactNativeJS|Glide"
adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png <path>
```
Путь к adb на машине: `C:\Users\vovir\AppData\Local\Android\Sdk\platform-tools\adb.exe`. Если устройство не видно — `adb kill-server && adb start-server`, переподключить USB.

## 7. Открытые вопросы владельцу
1. Удалять ли `/skia-demo` из сборки (по комментарию — да, в конце волны 6).
2. Коммитить ли правку `coloring.tsx` отдельно.
3. Ориентация: телефоны должны быть только landscape (как в коде), или на Android разрешить портрет?
