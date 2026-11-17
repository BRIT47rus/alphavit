# Ревью экрана «Трофеи» (trophies) — 2026-11-17

**Тип:** только аудит, код не менялся. Источники: код `src/app/trophies.tsx` (897 строк), общие компоненты (`BackButton`, `MusicButton`, `CelebrateIcon`, `FadeIn`), утилиты (`sounds.ts`, `storage.ts`, `dailyGift.ts`, `responsive.ts`, `theme.ts`), живой прогон в headless Chrome/CDP (статический экспорт `dist-trophies`, порт 8105), эталон — `docs/game-review-2026-11-12.md`. Предыдущие волны trophies: `docs/trophies-audit-2026-11-05.md`, `menu-ux-signals-2026-11-09.md`, Wave 0 R5-07.

**⚠ Рамка волны:** trophies — экран статистики. Счётчики ⭐/🔥/🎖️, достижения, 12+ рекордов — основной контент и НЕ подлежат удалению (волна «шапка без счётчиков» сюда не применяется). Аудит — про шапку/a11y/контраст/тап-зоны/движение/звук.

**Живой прогон:** выполнен (headless Chrome + CDP, 5 вьюпортов: 568×320, 844×390, 1024×768, 1440×900, 320×568-портрет; localStorage-сид 7 ⭐ / серия 3 / 2 из 7 достижений / 4 рекорда). Скриншот `trophies-844x390.png` снят; остальные роли — точные DOM-замеры (getBoundingClientRect + getComputedStyle). Тап по достижению — реальный CDP-клик со scrollIntoView.

---

## 1. Резюме

- **P1: 1** (шапка прижата к верху — тот же дефект, что чинили контейнерным фиксом в game v2/memory/missing-letter/bubbles/zaitsev-cubes/build-sentence/spot-it/trace-letter; trophies остался не прижатым к паттерну).
- **P2: 7** (контраст 4, a11y 2, тап-зона 1).
- **P3: 7.**
- **Функциональное ядро здорово:** mp3 достижений (`dostizhenieotkryto`/`dostizeniezakryto`) реально играет по тапу (live: 1 старт AudioBufferSourceNode + decodeAudioData 47 690 байт, `reportMissingVoice` без warn'ов); шапка не прыгает (Δ = 0 px между idle и тапом); CelebrateIcon popper — картинка (`celebrate-party-popper-3…webp`), не эмодзи; cleanup (`Speech.stop()` + `stopActionSound()`) на месте; двойной тап подарка защищён `giftBusyRef`; счётчики и 14 карточек рекордов на месте.

## 2. Регрессии от недавних волн

| Волна | Статус | Комментарий |
|---|---|---|
| trophies-audit-2026-11-05 (mp3 достижений, RECORD_CARDS) | ✅ держится | RECORD_CARDS 14 полей, `hasAnyRecord` из того же списка (trophies.tsx:56-76, 215); mp3 обеих фраз подключены (actionAudio.ts:60-61, файлы на диске) и играют (live-тап). |
| menu-ux-signals-2026-11-09 (BG-иконки) | ✅ | Альбом/видео-иконки — `ui-icons` картинки с эмодзи-фолбэком (trophies.tsx:308-319, 424-443). |
| Контейнерный фикс шапки (game v2 … trace-letter) | ❌ trophies пропущен | Все перечисленные экраны имеют `padTop 6/10 + padBottom 6`, `topBarH = padTop + buttonH + padBottom`; trophies — `height: r.s(44|52)` без внутренних отступов (trophies.tsx:219, 268) — кнопки с y=0. |
| Экран за пределами списка волн | — | `word-album.tsx`, `draw-letter.tsx`, `letter-piano.tsx`, `spot-it.tsx` появились после AGENTS.md; trophies не менялся (git log). |

## 3. Таблица «измерение × роль» (DOM-замеры live)

| Измерение | 568×320 | 844×390 | 1024×768 | 1440×900 | 320×568 портрет |
|---|---|---|---|---|---|
| BackButton y от верха (ожидание ≥ 5 px) | ❌ **0** | ❌ **0** | ❌ **0** | ❌ **0** | ❌ 0 (за гейтом) |
| MusicButton y от верха (≥ 5 px) | ❌ **1** | ❌ **1** | ❌ **1** | ❌ **1** | ❌ 1 |
| Высота шапки (44/52, без паддингов) | 44 | 52 | 52 | 62 | 44 |
| Скролл-контент, без гориз. переполнения | ✅ | ✅ | ✅ | ✅ | гейт «Поверни» (зафиксировано) |
| Кнопки достижений ≥ 44 px | ✅ 96+ | ✅ 113 | ✅ 113 | ✅ 132 | ✅ 96 |
| Кнопка «Получить» ≥ 44 px | ❌ **43** (P2-6) | ✅ 49 | ✅ 49 | ✅ 60 | ❌ 43 |
| «Сбросить звёзды» ≥ 44 px | ❌ **35** | ❌ **41** | ❌ 41 | ✅ 49 | ❌ 35 |
| role/label у «Получить» | ❌ DIV без role (P2-4) | | | | |
| role/label у «Сбросить звёзды» | ❌ DIV без role (P2-5) | | | | |
| Высота шапки idle → тап достижения | — | Δ 0 px ✅ | — | — | — |
| Ошибки консоли | 0 (только известный warn `useNativeDriver`) | | | | |
| Сеть 4xx | 0 | | | | |

Примечание к портрету 320×568: замеры прошли сквозь гейт (DOM рендерится), ребёнку виден оверлей-гейт «Поверни телефон» — поведение по паспорту (телефоны всегда landscape), зафиксировано, скролл не проверялся осознанно.

## 4. P1 — блокер

### P1-1. Шапка без внутренних отступов: «Назад»/«Музыка» прижаты к самому верхнему краю экрана (y = 0/1 px)
- **Что:** `topBarH = r.s(r.isSmall ? 44 : 52)` (trophies.tsx:219) равен ровно высоте кнопки; `styles.topBar` = `SCREEN_STYLES.topBar` (row/alignItems:center, без паддингов) + `justifyContent:'space-between'` (trophies.tsx:743-746). BackButton (trophies.tsx:269) и MusicButton (:273) заполняют полосу целиком: live на всех 5 ролях BackButton y=0 h=52, MusicButton y=1 h=50/41. Требование волны: y ≥ 5 px от верха полосы.
- **Почему это P1:** это не косметика — на ландшафтном телефоне под notch/скруглением экрана первый пиксель кнопки может уходить под системную зону; и это отступление от уже принятого паттерна 8 экранов (game v2, memory, missing-letter, bubbles, zaitsev-cubes, build-sentence, spot-it, trace-letter: `topBarPadTop = r.s(isPhone ? 6 : 10)`, `topBarH = padTop + topBarBtnH + r.s(6)`).
- **Файл:строка:** `src/app/trophies.tsx:219` (topBarH), `:268-274` (шапка), `:743-746` (styles.topBar).
- **Предложение:** контейнерный фикс вызывающего кода (⚠ `paddingVertical` в общие BackButton/MusicButton НЕ добавлять — прижим делается снаружи, 4+ прецедента): `topBarPadTop = r.s(isPhone ? 6 : 10)`, `topBarBtnH = r.s(r.isSmall ? 44 : 52)`, `topBarH = topBarPadTop + topBarBtnH + r.s(6)`; в шапке `paddingTop: topBarPadTop, paddingBottom: r.s(6)`. Тап-зоны не страдают (у BackButton hitSlop 12, у MusicButton — hitSlop до 44).

## 5. P2 — мешает

### P2-1. Контраст: цифры счётчиков — 1.73–2.78:1 на белом (⭐ 7, 🔥 3, 🎖️ 2/7)
- **Что:** `statBig` — `APP_THEME.accentGold` (#FFB800) по умолчанию (trophies.tsx:809-812), для серии перекрашен в `accentRed` (#FF6B6B, :500), для достижений — `accentGreen` (#6BCB77, :529). Замер live (844×390): `rgb(255,184,0)` / `rgb(255,107,107)` / `rgb(107,203,119)` на `rgb(255,255,255)`. Расчёт WCAG: **1.73 / 2.78 / 2.01** — ниже 3:1 даже для крупного текста (26 px bold). Это главный контент экрана (числа звёзд/серии/достижений) — самый читаемый элемент не проходит минимальный порог.
- **Файл:строка:** `src/app/trophies.tsx:476-479` (⭐), `:494-508` (🔥), `:523-534` (🎖️), стили `:809-812`.
- **Предложение:** тёмные пары этих акцентов (добавить 2 токена в `APP_THEME`, hex только в theme.ts — правило дизайн-системы), например `starDark` (#B8860B) уже есть; для красного/зелёного — тёмные варианты. Контент и размеры не трогать — меняется только цвет цифры.

### P2-2. Контраст: белый текст кнопки «Получить» на фиолетовом (#A66DD4) — 3.65:1 (на 568 — 14 px bold, порог 4.5)
- **Что:** `giftButtonText` — `APP_THEME.surface` (белый) на `giftButton` `accentPurple` (trophies.tsx:777, 782-785). Live: bg `rgb(166,109,212)`. На 844 (16 px bold) — «крупный» только с 18.66 px bold, формально порог 4.5:1; 3.65 < 4.5. Тот же стиль на альбоме, где фон переопределён в `accentBlue` (#4D96FF) — **2.95:1** (trophies.tsx:340) — хуже даже игрового P2-1 из ревью game.
- **Файл:строка:** `src/app/trophies.tsx:340` (accentBlue «Открыть»), `:434-437/440-442` (текст), `:777-785` (стили).
- **Предложение:** `APP_THEME.textOnAccent` (#1F1F1F) — на фиолетовом 4.52:1, на синем 5.59:1 (токен уже проверен тестом theme.test на accentBlue/accentGold).

### P2-3. Контраст: описание достижений `textSoft` (#A0A0A0) — 2.13:1 на закрытых, 2.61:1 на открытых карточках
- **Что:** `achievementDesc` — `APP_THEME.textSoft` (trophies.tsx:881-884) на `surfaceMuted` (закрытые, :867) / `surface` (открытые, :872). 8–13 px текст — порог 4.5:1; 2.13/2.61 — сильно ниже. Заголовки закрытых `textSecondary` на `surfaceMuted` — 4.15:1 (маргинально ниже 4.5).
- **Файл:строка:** `src/app/trophies.tsx:709-714` (текст), `:881-884` (стиль), фоны `:865-876`.
- **Предложение:** `achievementDesc` → `textMuted` (5.1:1 на белом; на surfaceMuted ≈ 4.6:1 — посчитать при фиксе) или `textSecondary`; заголовки закрытых → `textPrimary`.

### P2-4. Кнопка «Получить» — DIV без role/label: не кнопка для скринридера и не фокусируется с клавиатуры
- **Что:** `TouchableOpacity` подарка имеет только `onPress`/`disabled` (trophies.tsx:409-421) — без `accessibilityRole`/`accessibilityLabel`. RNW рендерит её как `<div>` (live: tag DIV, role=null, label=null), а не `<button>` — недоступна Tab'ом и не объявлена кнопкой. Соседний тапабельный блок «Альбом слов» — образец (role+label, trophies.tsx:286-293).
- **Файл:строка:** `src/app/trophies.tsx:409-421`.
- **Предложение:** `accessibilityRole="button"`, `accessibilityLabel={giftBusy ? 'Получаю подарок' : 'Получить подарок, посмотри видео'}`, `accessibilityState={{ disabled: giftBusy }}` (+ прямые `aria-disabled`/`aria-busy` при необходимости — образец study `1677f07`).

### P2-5. Кнопка «Сбросить звёзды» — DIV без role/label (та же проблема)
- **Что:** `TouchableOpacity` сброса (trophies.tsx:727-733) без `accessibilityRole`/`accessibilityLabel`; live: DIV, role=null. Это родительская опасная кнопка (за kidAlert-подтверждением) — для SR особенно важна честная роль+лейбл.
- **Файл:строка:** `src/app/trophies.tsx:727-733`.
- **Предложение:** `accessibilityRole="button"`, `accessibilityLabel="Сбросить звёзды"`.

### P2-6. Тап-зона «Сбросить звёзды» 106×35 (568×320) и 125×41 (844×390) — ниже 44 px по высоте
- **Что:** высота = 2×`r.s(12)` паддинг + текст ~13–16 px; на 568 (scale 0.85) — 35 px, на 844 — 41 px, 1024×768 — 41 px (tap-зона по ширине «alignSelf:center» узкая). Кнопка редко нужная, но это единственный тапабельный элемент блока — промах = тап мимо.
- **Файл:строка:** `src/app/trophies.tsx:728` (`padding: r.s(12)`), `:891-893` (styles.resetButton).
- **Предложение:** `minHeight: 44` + `hitSlop={{ top: 8, bottom: 8 }}` (паттерн «Повторить» из game-фиксов) или увеличить `paddingVertical`.

### P2-7. Контраст: `recordValue` — золотой #FFB800 на белой карточке рекорда — 1.73:1
- **Что:** значения рекордов (12, 6, 14…) — `APP_THEME.accentGold` (trophies.tsx:842-845), карточки — `surface` (белые, :835-841). 14–30 px bold; на small 14 px — мелкий текст (порог 4.5), на планшете 30 px bold — крупный (3.0); 1.73 — ниже обоих. Числа рекордов — контент, не удалять; цвет же делает их почти невидимыми на белом.
- **Файл:строка:** `src/app/trophies.tsx:572-577` (рендер), `:842-845` (стиль).
- **Предложение:** тот же тёмный золотой токен, что в P2-1 (starDark #B8860B или новый тёмный аналог — контраст #B8860B на белом ≈ 5.0:1, на карточке совпадает с белым).

## 6. P3 — косметика / на заметку

1. **`accessibilityRole="text"` у карточек рекордов не транслируется RNW 0.86** (trophies.tsx:560): live — `<div aria-label="Мемори, лучший результат: 12">` без role. SR в режиме чтения всё же зачитает aria-label generic-элемента; роль «не кнопка» правильная, но семантики нет. Кандидат — `accessibilityRole="text"` оставить + проверить на реальном VoiceOver; либо статичный текст без aria-обёртки (число+подпись и так текстовые узлы).
2. **У достижений нет `accessibilityState`** (`disabled`/`selected` по unlocked, trophies.tsx:662-671): label уже честно говорит «Пока закрыто», поэтому не P2. Если выровнять с study `1677f07` — добавить `accessibilityState={{ disabled: !isUnlocked }}` + `aria-disabled`.
3. **Три карточки статистики — «немые» контейнеры** (trophies.tsx:464-537): нет `accessibilityLabel` уровня карточки («7 звёзд», «серия 3 дня»); SR зачитает разрозненные узлы «⭐ 7 звёзд». Сгруппировать лейблом на карточке.
4. **`emptyText`/`resetText` фиксированный `lineHeight: 22`** (trophies.tsx:889) при адаптивном fontSize — на планшете (font 14→22 ок), на small не мешает; просто несимметрично с остальными стилями без lineHeight. Кандидат на `lineHeight ≥ fontSize` вручную, не критично.
5. **Подарок «не получен» — эмодзи 🎁, а не картинка** (trophies.tsx:384-385): картинки-подарка в ассетах нет (осознанно, комментарий на месте). Отметить как потенциальную задачу для `ui-icons`/`celebration` при следующей перегенерации ассетов.
6. **Плашка «Готово» — `accentGreen` фон, `textDark` текст** — 6.28:1, но токен `giftButtonTextDone` дублирует логику `textOnAccent` (8.19:1 на зелёном); унификация по вкусу.
7. **`TOTAL_ALBUM_WORDS` читает весь пул на импорте модуля** (trophies.tsx:47) — 34 слова; на холодном старте чанка это разовый проход по массиву, копейки. Не трогать.

## 7. Что в порядке (не переделывать)

- **Счётчики и контент:** 3 карточки (⭐ звёзды / 🔥 серия / 🎖️ 2/7 достижений) + 14 карточек рекордов из RECORD_CARDS + сетка достижений — всё на месте, `hasAnyRecord` синхронен с карточками (trophies.tsx:215).
- **Звук достижений:** тап играет mp3-запись (`dostizhenieotkryto` для открытых / `dostizeniezakryto` для закрытых) через `playActionSound` (trophies.tsx:136-146); live: 1 источник + decode 47 690 байт, `reportMissingVoice` молчит (файлы на диске, карты actionAudio.ts:60-61, 198-199). TTS на экране — 0 (Speech только `.stop()` в cleanup, :120). Явный `Haptics.selectionAsync()` (:137) — единственный источник вибрации тапа (playActionSound не вибрирует — sounds.ts:236-242), дублей нет.
- **Cleanup фокуса:** `Speech.stop()` + `stopActionSound()` (trophies.tsx:118-123) — mp3 не доигрывает в меню.
- **Шапка не прыгает:** контент шапки статичен (титул + 2 общие кнопки); live Δ высоты = 0 px при тапе достижения и при смене стейта подарка (52 до/после).
- **Праздник:** CelebrateIcon popper при полученном подарке — картинка `celebrate-party-popper-3…webp` (не эмодзи), `reduceMotion` проброшен (trophies.tsx:387-392); FadeIn пустых стейтов тоже с `reduceMotion` (:589, :639).
- **Двойной тап подарка:** `giftBusyRef` — синхронный двойник `giftBusy` (trophies.tsx:97-98, 169-170).
- **Сброс звёзд:** только при stars>0, через `showKidAlert` (не Alert.alert — веб-ловушка соблюдена, :151-164), `resetStars` сам зовёт `scheduleCloudSync` (правило 12 AGENTS.md).
- **Альбом слов:** роль+лейбл с живым счётчиком «0 из 34» (trophies.tsx:286-304).
- **Дизайн-система:** хардкод-hex в trophies.tsx — 0 (все цвета токены); тени/радиусы через SIZES; фон — ScreenBackground preset.
- **Гейт «первый тап»:** на trophies нет mount-озвучки — правило 16 не задействовано (молчит и при prefetch).

## 8. Не проверено

- **Слух:** фактическое звучание обеих фраз достижений (браузер без аудиовыхода; подтверждена загрузка/декод/старт буфера).
- **Натив (Android):** геометрия, `isSmall`-ветки (там он настоящий), вибрация `selectionAsync`, TalkBack.
- **iframe Яндекса:** реклама подарка (`showRewardedAd`), паузы звука, cloud sync.
- **reduceMotion вживую** (эмуляция prefers-reduced-motion не включалась) — по коду гейты на месте (CelebrateIcon/FadeIn).
- **Скриншоты 4 из 5 ролей** — снят только 844×390; остальные — DOM-замеры.
- **Портрет 320×568 скролл** — за оверлей-гейтом не проверялся (по паспорту так и должно быть).

## 9. Проверки сборки (baseline до фиксов)

- `node node_modules\typescript\bin\tsc --noEmit --pretty false` → **0 ошибок**.
- `npm.cmd run check` → exit 0 (3 известных предупреждения: сироты аудио ×2, cmd AutoRun cp1251).
- ESLint `src/app/trophies.tsx` → 0 проблем (файл не менялся).
- jest → 44/45 suites, 390/391 тестов; **1 fail — `zaitsevHeaderClean.test.ts:69` — параллельная сессия владельца** (uncommitted `zaitsev-cubes.tsx` + её же тест в git status), к trophies отношения не имеет.
- `npx.cmd expo export --platform web` → exit 0 (dist-trophies, 24 чанка; страж-тестов в dist нет).

## 10. Параллельные сессии

`git status` перед ревью: изменены владельцем/параллельной сессией `src/app/zaitsev-cubes.tsx`, `src/components/zaitsev/zaitsevHeaderClean.test.ts`, `src/data/menuGames.ts`, `src/utils/imagePrefetch.ts`, `src/utils/mediaPreloader.ts`, `src/utils/mediaPreloader.test.ts` — **не откатывать, не трогать**; trophies.tsx чист.
