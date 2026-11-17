# Волна «Кубики Зайцева» — дискотека при собранном слове — 2026-11-17

Один атомарный коммит: **`5e91e0f`** (код + страж `zaitsevDisco.test.ts` (7), попутно точность стража шапки). Компонент общий — **не менялся вообще** (`git diff` по `src/components/common/DiscoBackdrop.tsx` пуст), WordWinDisco build-word v2 не подключался.

## Что сделано (минимальный дифф, +106/−3 в двух файлах)

| Точка | Фрагмент |
|---|---|
| Импорт | `import DiscoBackdrop from '../components/common/DiscoBackdrop';` |
| Цвета (как в game) | `const DISCO_COLORS = [APP_THEME.accentBlue, APP_THEME.accentPurple, APP_THEME.accentGold, APP_THEME.accentGreen, APP_THEME.accentBlue] as const;` |
| State | `const [discoOn, setDiscoOn] = useState(false);` — рядом с `confettiTrigger` |
| Место триггера | `handleWin`, ровно одна точка победы: сразу после `setConfettiTrigger((c) => c + 1);` → `setDiscoOn(true);` (победная логика не перестраивалась, дублей нет) |
| Cleanup | в cleanup `useFocusEffect` — `setDiscoOn(false);` (паттерн game: не «доигрывать» за экраном) |
| Рендер | первым ребёнком `<ScreenBackground preset="zaitsevCubes">`, до `<SafeAreaView>` — слой за контентом, z-index не выкручивался (идентично game/spot-it; pointerEvents="none" внутри компонента) |

```jsx
{discoOn && (
  <DiscoBackdrop
    colors={DISCO_COLORS}
    bounds={{ width: r.width, height: r.height }}
    reduceMotion={reduceMotion}
    onDone={() => setDiscoOn(false)}
  />
)}
```

**Отклонение от ТЗ (зафиксировано):** ТЗ описывало API `<DiscoBackdrop trigger={number} />` — у общего компонента такого пропа нет (и менять его запрещено тем же ТЗ). Подключение сделано паттерном game/spot-it (`discoOn` + `onDone`), что наблюдаемо эквивалентно «триггеру по инкременту»: повторная победа перемонтирует слой (`discoOn` уходит в false по `onDone` до следующей победы — пауза между словами ≫ 1.6 с).

**Не тронуты (подтверждено стражем):** 🏆 CelebrateIcon medal bounce, Confetti, `addStars(WIN_STARS)` / `incrementBestScore('zaitsevWords', 1)`, `sessionWordNum`, голосовые цепочки `playVoiceSequence`, маскот и `wrongStreakRef`, шапка (волна 2026-11-16 + удаление названия), storage-ключи, `zaitsevData.ts`, `DiscoBackdrop.tsx`.

## Страж-тест `src/components/zaitsev/zaitsevDisco.test.ts` (7 тестов)

DiscoBackdrop импортирован; WordWinDisco НЕ подключён; JSX `<DiscoBackdrop` с `colors/bounds/reduceMotion/onDone`; `discoOn` объявлен и `setDiscoOn(true)` стоит в одной точке с Confetti-триггером; cleanup гасит; цвета — только токены (запрет hex); праздник не пострадал (medal/bounce/Confetti/addStars/incrementBestScore/playVoiceSequence); слой — до SafeAreaView.

Попутный фикс точности: `zaitsevHeaderClean.test.ts` — запрет названия уточнён до JSX-литерала `/'Кубики/` (имя игры в докблоке/комментариях файла — валидно; прошлый полный прогон 391/391 был зелёным, краевой случай вскрылся в одном из забегов).

## Проверки

- **tsc:** 0 (после коммита и в конце волны).
- **`npm.cmd run check`:** exit 0 (3 известных предупреждения окружения).
- **ESLint:** 0 ошибок / 0 warnings в изменённых файлах (baseline репо без изменений).
- **jest:** **391/391** (45 сьютов, +7 стражей zaitsevDisco). Один раз в промежуточном полном прогоне был 1 невоспроизводимый флейк (в двух повторных прогонах и точечных — всё зелёное; в zaitsev-сьютах отказов не было).
- **`npx expo export --platform web`:** exit 0; grep `zaitsevDisco` по dist — **0 вхождений** (тест не попал в бандл, живёт в components/).
- **Live-прогон** (dist + статик-сервер 8108 + headless Chrome/CDP + iframe-вьюпорт harness; сборка слов синтетическими тапами, диско ловился поллом `data-testid^="disco-circle"` сразу после каждого тапа):

| Вьюпорт | Раунд | Диско в DOM | pointerEvents | Вращение поймано | Исчезло | Ввод не блокирован |
|---|---|---|---|---|---|---|
| 568×320 | СОБАКА (3/3) | **5 кругов** | **none** | ✓ tr1 identity → tr2 ≈56° (+350 мс) | ✓ 1376 мс | ✓ модалка + «Далее» кликабелен |
| 844×390 | ОБЛАКО/МЫШКА/РОМАШка (3 победы) | **5 кругов** ×3 | **none** | ✓ (≈30°→130°) | ✓ 1175–1211 мс | ✓ «Далее» ×3 |
| 1024×768 | МЫШКА (2/2) | **5 кругов** | **none** | ✓ ≈5°→124° | ✓ 1234 мс | ✓ |
| 1440×900 | РОМАШКА (3/3) | **5 кругов** | **none** | ✓ | ✓ 1242 мс | ✓ |
| 1024×768 + reduceMotion (CDP `prefers-reduced-motion`) | УЛИТКА (3/3) | **5 кругов** | **none** | **без вращения**: tr1 = matrix(1,0,0,1,0,0), tr2 не дожил — слой исчез раньше (+350 мс замер) | ✓ ~804 мс от поимки (статичный слой 400 мс) | ✓ |
| 568×320, золотой 5-й | ЩУКА → ЗАЯЦ → МЫШКА → СОБАКА → **РОМАШКА (золотое)** | **5 кругов на каждой из 5 побед** | none ×5 | ✓ ×5 | ✓ 1186–1216 мс ×5 | ✓ «Далее» ×5 |

- **Золотое слово + диско вместе:** на 5-й победе `celebrate-gold-medal-bg.webp` (CelebrateIcon medal bounce) присутствует в DOM одновременно с диско-слоем; разные слои, конфликта нет (визуально не проверить — occluded, по построению: диско за контентом, медаль на карточке).
- **ReduceMotion:** компонент сам, своих анимаций не добавлялось (п. C ТЗ) — подтверждено CDP-эмуляцией.
- **Консоль/сеть:** 0 новых 4xx/5xx; ошибки — известные артефакты headless: `sdk.js` (SyntaxError вне iframe Яндекса) и «Blocked call to navigator.vibrate…» (haptics без жеста в headless); в части прогонов — ERR_CONNECTION_REFUSED на чанках **меню-префетча** — артефакт нестабильности тестового статик-сервера (гонка с параллельным `expo export` владельца, сервер упал посреди золотого прогона; на успешном прогоне вьюпортов ошибок вне sdk.js/vibrate не было). К геймплею zaitsev эти чанки отношения не имеют — раунд собирался полностью.
- **Spot-check регресса:** `/game` — 4 клика → победа → диско **5 кругов**, none, вращение поймано, исчезло 972 мс; `/missing-letter` — 4 клика → победа → диско **5 кругов**, none, вращение, 951 мс. Общий компонент не тронут — их диско живы.
- Occluded-окно: rAF/CSS-анимации дрожат — вращение поймано матрицами в кадрах (не непрерывный лог), исчезновение — DOM-поллом (ш/оговорка как в прошлых волнах).

## Не проверено живьём (честно)

- Натив (Android), **iframe Яндекс Игр** (SDK/реклама/паузы звука), реальная сеть.
- **Звук на слух** (win/star поверх диско — диско немой по построению; микс не слушался).
- **reduceMotion системным тумблером** — только CDP-эмуляция `prefers-reduced-motion`.
- **Реальный тач пальцем**, пружинки вживую (synthetic click не активирует Pressable-анимации — известно по прошлым волнам), **скринридеры** (слой `accessible=false` — по коду).
- Скриншоты (окно occluded — все цифры из DOM/computed style).
- Визуальный конфликт «диско ↔ золотая рамка» на золотом слове — по построению (слои), вживую глазом не смотрелось.

## Открытые вопросы

1. **API-отклонение** (см. выше): ТЗ описывало `trigger={number}`, у компонента его нет; если владелец хочет именно trigger-API — это правка общего компонента с ретро-переводом game/missing-letter/spot-it на него (отдельная волна; сейчас — паттерн game как эталон и просит).
2. **`DISCO_COLORS` — как в game** (5-й цвет — повтор accentBlue). В missing-letter 5 цветов различны (accentYellow пятым). Визуальная разница — одна строка, если владелец хочет «как в missing-letter».
3. Диско стартует вместе с `playSfx('win')` (немой слой) — на слух не оценивалось, микс звука и анимации по таймингам совпадает (1200 мс) с FlyingEmojiBurst-эталоном.
