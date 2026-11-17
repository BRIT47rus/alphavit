# Фикс-волна «Трофеи» (trophies) по ревью — 2026-11-17

Ревью-источник: `docs/trophies-review-2026-11-17.md` (аудит без правок). В этой волне код менялся. Закрыты **P1-1 и все P2-1…P2-7**; P3 не тронуты (не обязательны, решение владельца — список внизу).

## Git status до старта и параллельная сессия

- **До старта волн (ревью):** изменены владельцем/параллельной сессией `src/app/zaitsev-cubes.tsx`, `src/components/zaitsev/zaitsevHeaderClean.test.ts`, `src/data/menuGames.ts`, `src/utils/imagePrefetch.ts`, `src/utils/mediaPreloader.ts`, `src/utils/mediaPreloader.test.ts` — не откатывались, не трогались; `trophies.tsx` был чист. Baseline jest имел 1 fail (`zaitsevHeaderClean.test.ts:69`) — чужая незакоммиченная работа; к моменту финального прогона параллельная сессия её починила (финал 46/46).
- **Во время волны:** параллельная сессия коммитила свои волны между моими коммитами (`5e91e0f` zaitsev-диско, `243fd49` pwa-иконки) — мои коммиты её файлов не содержали (проверка `git log --stat`); headless Chrome/CDP делился с её харнессом (vp.html:8108, zaitsev) — часть live-прогонов конкурировала за таргет (см. «Живой прогон»).
- **Дополнительный прогон ТЗ (после коммита `8019d5f`):** git status показал **незакоммиченные правки параллельной сессии в `src/app/trophies.tsx`** — вписывание `voiceKeys` mp3 в 4 вызова `showKidAlert` внутри `handleDailyGift` (`podarokuzePoluchenovozvrashchaisya`, `vidioneudosmotrenopoluchitpodarok`, `reklamanedostupnapoprobuypozzhe`, `podarokpoluchen` — ровно рекомендации `voice-audit-2026-11-17`) + правки `index.tsx`/`PremiumLockModal.tsx`/`actionAudio.ts`. **Сработало стоп-правило: trophies.tsx не трогается до их коммита, ручного мерджа нет.** Пересечения с блоками A/B/C нет (их правки — только `handleDailyGift`, который эта волна и так не трогала); tsc по рабочему дереву с их правками — 0 ошибок. Отложено до их коммита: переименование токенов под нейминг ТЗ (см. «Отклонения от ТЗ», п. 1).

**Рамка соблюдена:** счётчики ⭐/🔥/🎖️, достижения и 14 карточек рекордов — основной контент, **не удалялись и не уменьшались**; менялись только цвета/роли/тап-зоны/отступы шапки. Страж `components/trophies/trophiesHeaderClean.test.ts` фиксирует их наличие (в т.ч. длина RECORD_CARDS = 14).

## Коммиты (атомарные)

| Коммит | Блок | Что |
|---|---|---|
| `7cd2ccd` | — | ревью-отчёт (код не менялся) |
| `8569233` | A | P1-1: контейнерный фикс шапки (padTop 6/10 + padBottom 6, topBarH = padTop + кнопка + padBottom) |
| `0d6e44b` | B | P2-1/P2-2/P2-3/P2-7: контраст — тёмные пары акцентов (3 новых токена), textOnAccent на кнопках подарка/альбома, тёмные тексты достижений; +3 контраст-теста в `theme.test.ts` |
| `fbd3542` | C | P2-4/P2-5/P2-6: role/label/state у «Получить» и «Сбросить звёзды», hitSlop тап-зоны сброса |
| `eecfdb0` | D | страж `trophiesHeaderClean.test.ts` (ВНЕ src/app) |
| `262eb4a` | D+ | страж +3 (догонка ТЗ): RECORD_CARDS.length = 14, role/label/state-ассерты «Получить»/«Сбросить» |
| `243fd49`*, `5e91e0f`* | — | (*коммиты параллельной сессии между моими, в волну не входят) |
| *(этот коммит)* | E | отчёт фиксов + INDEX + PROJECT_STATE |

## Задача A — P1-1 (шапка)

| Было (live, ревью §3) | Стало (live, этот прогон) |
|---|---|
| bar h 44/52/52/62, pt=0 pb=0; BackButton y=0 (все роли), MusicButton y=1 | bar h 54/64/68/81; pt 5/6/10/12, pb 5/6/6/7; BackButton y=5/6/10/12, MusicButton y=6/8/12/14 |

- `trophies.tsx:220-227`: `topBarPadTop = r.s(isPhone ? 6 : 10)`, `topBarBtnH = r.s(r.isSmall ? 44 : 52)`, `topBarH = topBarPadTop + topBarBtnH + r.s(6)` — дословно паттерн game v2/memory (прецедент ×8).
- `trophies.tsx:279-288`: в шапке `paddingTop: topBarPadTop, paddingBottom: r.s(6)`.
- ⚠ **paddingVertical в общие BackButton/MusicButton НЕ добавлялся** (прижим снаружи; правило волны). Страж D фиксирует это.
- Тап-зоны не пострадали: у BackButton hitSlop 12, у MusicButton — свой hitSlop до 44.
- Требование «y ≥ 5 px от верха полосы» — выполняется на всех 4 landscape-ролях (таблица live внизу).

## Задача B — P2-1, P2-2, P2-3, P2-7 (контраст)

| P | Элемент | Было (WCAG на подложке) | Стало | Live (getComputedStyle) |
|---|---|---|---|---|
| P2-1 | цифра ⭐ звёзд | `accentGold` #FFB800 на белом — **1.73:1** | `goldTextDark` #8B6508 — **5.30:1** | `rgb(139,101,8)` на `rgb(255,255,255)` |
| P2-1 | цифра 🔥 серии | `accentRed` #FF6B6B на белом — **2.78:1** | `redTextDark` #C0392B — **5.44:1** | `rgb(192,57,43)` |
| P2-1 | 🎖️ 2/7 достижений | `accentGreen` #6BCB77 на белом — **2.01:1** | `greenTextDark` #2E7D32 — **5.13:1** | `rgb(46,125,50)` |
| P2-7 | значения рекордов | `accentGold` на белой карточке — 1.73:1 | `goldTextDark` — 5.30:1 | (тот же токен) |
| P2-2 | текст «Получить»/«Открыть» | белый `surface` на `accentPurple` — 3.65:1 / на `accentBlue` — 2.95:1 | `textOnAccent` #1F1F1F — 4.52 / 5.59:1 | токен уже покрыт тестами theme.test |
| P2-3 | заголовок закрытого достижения | `textSecondary` на `surfaceMuted` — 4.15:1 (< 4.5) | `textPrimary` — 7.20:1 | обе ветки → textPrimary |
| P2-3 | описание достижения | `textSoft` — 2.13:1 (surfaceMuted) / 2.61:1 (surface) | открытые: `textSecondary` на белом — 5.13:1; закрытые: `textPrimary` на surfaceMuted — 7.20:1 | цвет задаётся по `isUnlocked` |

- `theme.ts`: добавлены 3 токена рядом с `textOnAccent` (`goldTextDark`/`redTextDark`/`greenTextDark`) с комментариями-расчётами — hex только в theme.ts (правило дизайн-системы). Выбор #8B6508: существующий `starDark` #B8860B даёт лишь 3.25:1 на белом — недостаточно для `recordValue` 14 px bold на small.
- `theme.test.ts`: +3 теста (тёмные пары ≥4.5 на surface; textOnAccent на accentPurple/accentBlue; textSecondary/textPrimary на подложках достижений) — jest 46/46, **403/403** (+3 к baseline 391–1 параллельной сессии… фактически после коммитов B/D полный прогон 403 зелёный; baseline-1 fail `zaitsevHeaderClean` к моменту финального прогона исчез — параллельная сессия владельца починила свой тест).
- Контент не менялся: размеры цифр, число карточек, тексты — прежние.

## Задача C — P2-4, P2-5, P2-6 (a11y + тап-зоны)

| P | Файл:строка | Было | Стало | Live |
|---|---|---|---|---|
| P2-4 | `trophies.tsx:429-433` («Получить») | TouchableOpacity без role/label → RNW рендерит `<div>` (не кнопка, не фокусируется) | `accessibilityRole="button"`, `accessibilityLabel="Получить подарок, посмотри видео"`, `accessibilityState={{ disabled: giftBusy }}` + прямое `aria-disabled` (образец study `1677f07`/game-фиксов) | `<button role="button" aria-label="Получить подарок, посмотри видео">` 132×49 |
| P2-5 | `trophies.tsx:750-756` («Сбросить звёзды») | без role/label → DIV | `accessibilityRole="button"`, `accessibilityLabel="Сбросить звёзды"` | `<button role="button" aria-label="Сбросить звёзды">` |
| P2-6 | `trophies.tsx:755` | 106×35 (568) / 125×41 (844) — < 44 по высоте | `hitSlop={{ top: 8, bottom: 8 }}` (визуал не растёт; паттерн «Повторить» из game-фиксов) | визуал 125×41 + slop → эффективная зона ≥ 44 |

## Задача D — страж

`src/components/trophies/trophiesHeaderClean.test.ts` (по образцу gameHeaderClean; **вне `src/app/`** — иначе expo-router собирает его веб-чанком, грабли ×6). 9 тестов после догонки ТЗ (`262eb4a`):
- шапка на общих `BackButton`/`MusicButton` (импорт + использование);
- нет `paddingVertical` в вызовах общих кнопок;
- контейнерный прижим на месте (`topBarPadTop`, формула topBarH, paddingTop/paddingBottom);
- счётчики ⭐/🔥/🎖️, `{stars}`, `{streak}`, `{unlockedCount}/{totalAchievements}` на месте;
- «Достижения»/«Личные рекорды» + RECORD_CARDS.map/ACHIEVEMENTS.map + **длина RECORD_CARDS = 14**;
- **«Получить»: role="button" + динамический label + accessibilityState.disabled + aria-disabled**;
- **«Сбросить звёзды»: role="button" + label + hitSlop {8,8}**;
- mp3 достижений через `playActionSound`, `stopActionSound`/`Speech.stop()` в cleanup, `Speech.speak` отсутствует.

Проверено: `grep HeaderClean dist-trophies` — 0 вхождений (страж не попал в веб-сборку).

## Отклонения от ТЗ волны (зафиксировано)

1. **Нейминг тёмных токенов.** ТЗ B1: `accentRedDark`/`accentGreenDark` рядом со `starDark` и золото через `starDark`. Фактически: `starDark` (#B8860B) на белом даёт **3.25:1** — собственный тест ТЗ B3 «starDark на surface ≥ 4.5:1» с этим hex падает бы, поэтому золото получило отдельный токен `goldTextDark` #8B6508 (5.30:1). Красный/зелёный названы `redTextDark` #C0392B / `greenTextDark` #2E7D32 и живут рядом с `textOnAccent` (блок нейтральных/текстов, а не акцентов — они именно текстовые пары). Требование контраста ≥ 4.5:1 выполнено для всех трёх. **Переименование под нейминг ТЗ отложено:** трогает usages в `trophies.tsx`, а там незакоммиченные правки параллельной сессии (стоп-правило).
2. **Контраст-тесты** добавлены в `theme.test.ts` (по образцу game-волны), не в `studyColors.test.ts` — там проверки палитры букв; текстовые пары темы исторически в theme.test.
3. **Тап-зона «Сбросить»** — `hitSlop {8,8}` без `minHeight: 44`: визуал 41 px + slop даёт зону ≥ 44 без сдвига вёрстки (паттерн «Повторить» из game-фиксов; ревью предлагало любой из двух).

## Расчёт WCAG (тёмные пары, hex только в theme.ts)

| Токен | hex | На | Ratio | Кому |
|---|---|---|---|---|
| `goldTextDark` | #8B6508 | surface #FFFFFF | **5.30:1** | цифра ⭐, recordValue (starDark #B8860B = 3.25:1 — забракован) |
| `redTextDark` | #C0392B | surface | **5.44:1** | цифра 🔥 серии |
| `greenTextDark` | #2E7D32 | surface | **5.13:1** | 🎖️ N/M достижений |
| `textOnAccent` (есть) | #1F1F1F | accentPurple #A66DD4 | **4.52:1** | «Получить» |
| `textOnAccent` (есть) | #1F1F1F | accentBlue #4D96FF | **5.59:1** | «Открыть» |
| `textPrimary` (есть) | #4A4A4A | surfaceMuted #EFE7D6 | **7.20:1** | заголовки/описания закрытых достижений |
| `textSecondary` (есть) | #6E6E6E | surface #FFFFFF | **5.13:1** | описания открытых достижений |

## Живой прогон «после» (headless Chrome/CDP, dist-trophies на 8105)

| Элемент / измерение | Ожидание | 568×320 | 844×390 | 1024×768 | 1440×900 |
|---|---|---|---|---|---|
| Высота шапки | padTop+кнопка+6 | 54 (5+44+5) | 64 (6+52+6) | 68 (10+52+6) | 81 (12+62+7) |
| y «Назад» | ≥ 5 | ✅ 5 | ✅ 6 | ✅ 10 | ✅ 12 |
| y «Музыка» | ≥ 5 | ✅ 6 | ✅ 8 | ✅ 12 | ✅ 14 |
| Иконки ⊆ кнопкам ⊆ полосе | да | ✅ | ✅ | ✅ | ✅ |
| Прыжок шапки idle → тап достижения | Δ ≤ 1 | — | ✅ Δ 0 | — | — |
| mp3 достижения по тапу | играет | — | ✅ 1 старт буфера + decode 47 690 байт, `reportMissingVoice` без warn'ов | | |
| «Получить» | role+label ≥44 | — | ✅ BUTTON 132×49, aria-label | | |
| «Сбросить звёзды» | role+label, зона ≥44 | ✅ BUTTON + hitSlop | ✅ | ✅ | ✅ |
| Цвета цифр счётчиков | тёмные токены | ✅ 8B6508/C0392B/2E7D32 (одинаково на всех ролях) | | | |
| Консоль | 0 ошибок кроме известных | ✅ только известные warn `useNativeDriver` (Animated) + yandex IFrameURL из общего Chrome с параллельной сессией | | | |
| Сеть | 0 новых 4xx | ✅ 0 | | | |

Портрет 320×568: за оверлей-гейтом «Поверни телефон» (поведение по паспорту, зафиксировано в ревью); повторный DOM-замер в этой сессии не удался — headless Chrome делился с параллельной сессией (zaitsev-харнесс, vp.html:8108), навигации конкурировали. Геометрия шапки портрета следует той же ветке `isPhone`, что и 568×320 (измерено: padTop 5, y=5).

## Команды проверок (порядок соблюдён, на каждом коммите tsc)

| Команда | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | **0 ошибок** (после каждого из 4 код-коммитов) |
| `npm.cmd run check` | exit 0 (3 известных предупреждения: сироты аудио ×2, cmd AutoRun cp1251) |
| `npx.cmd eslint` по изменённым файлам (trophies.tsx, theme.ts, theme.test.ts, страж) | 0 ошибок / 0 предупреждений |
| `npm.cmd test` | **46/46 suites, 403/403 тестов** (baseline был 45/45, 391: один fail — чужой `zaitsevHeaderClean` параллельной сессии; +6 страж trophies, +3 контраст-теста, затем страж расширен до 9 — 8/8 после догонки) |
| `npx.cmd expo export --platform web` | exit 0 (dist-trophies, 24 чанка; grep HeaderClean по dist — 0) |
| Live CDP | см. таблицу выше |

После догонки ТЗ (`262eb4a`): tsc 0 (по рабочему дереву, включая незакоммиченные voiceKeys-правки параллельной сессии — конфликтов нет), страж trophiesHeaderClean 8/8, eslint 0.

## Не тронуты (по рамке волны)

- ACHIEVEMENTS, BestScores, RECORD_CARDS, `hasAnyRecord` — структура данных.
- `handleDailyGift`, `handleReset`/`resetStars` — логика (включая `giftBusyRef`, kidAlert, cloud-sync через resetStars).
- `getStars`/`getBestScores`/`getStreak` — чтения.
- Общие `BackButton`/`MusicButton` — правился только вызывающий код (проверено стражем).
- `EMPTY.trophies`/`EMPTY.records`, FadeIn, CelebrateIcon — как были (reduceMotion уже гейтится).
- mp3-озвучка достижений — не менялась (live: играет, 0 warn).

## Не проверено

- **Натив (Android):** геометрия шапки, `isSmall`-ветки, вибрация `selectionAsync`, TalkBack — эмулятора нет.
- **iframe Яндекса:** реклама подарка, паузы звука, Game Ready, cloud sync.
- **Слух:** фактическое звучание фраз достижений (подтверждены загрузка/декод/старт буфера, браузер без аудиовыхода).
- **reduceMotion вживую** (эмуляция prefers-reduced-motion не включалась) — по коду гейты на месте (CelebrateIcon/FadeIn).
- **Реальный тач, скриншоты** 4 из 5 ролей (окно делилось с параллельной сессией; снят только 844×390 в ревью).

## Открытые вопросы (решение владельца)

1. **P3-1 `accessibilityRole="text"` карточек рекордов не транслируется RNW 0.86** (DOM: `div[aria-label]` без role) — читать как есть или переделать на плоский текст.
2. **P3-2** `accessibilityState` для закрытых достижений (label уже говорит «Пока закрыто»).
3. **P3-3** групповые labels трёх карточек статистики («7 звёзд» и т.п.).
4. **P3-5** картинка для неполученного подарка (сейчас 🎁 эмодзи — картинки-подарка нет в ассетах).
5. **Параллельная сессия:** zaitsev-волна использовала тот же headless Chrome — на будущие live-прогоны лучше отдельный user-data-dir/порт (в этой сессии часть прогонов конкурировала за таргет).
