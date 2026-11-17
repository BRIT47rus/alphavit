# Фикс-волна «Родительский контроль» (parents) по ревью — 2026-11-17

Ревью-источник: `docs/parents-review-2026-11-17.md` (аудит без правок). Здесь код менялся. Выполнены **P1-1 + все P2-1…P2-6 + P3-1/P3-2/P3-3**; мёртвый код в ревью — пусто, «коммит D» старого плана пропущен (решение владельца). Отчёт — один на волну (фазы 2–3).

## Git status до старта и параллельная сессия

- **СТОП-проверки фазы 2 пройдены:** `parents.tsx`, `theme.ts`, `BackButton.tsx` — чистые; отчёт фазы 1 в истории.
- ⚠ **Пересчёт хэша:** в ТЗ указан `bf7734e` — во время фазы 1 этот коммит был переписан в `a679b49` (из него отделяли застейдженное чужое удаление `OrientationGate.tsx`, см. отчёт ревью). Смысл условия («отчёт закоммичен») выполнен.
- **Параллельная сессия (orientation-рефакторинг + voiceKeys) коммитила между моими коммитами:** `d3b78ea` (OrientationHint + страж + отчёт), `780e042` (docs followup). Их файлы (`_layout.tsx`, `components/orientation/*`, `index.tsx`, `trophies.tsx`, `PremiumLockModal.tsx`, `actionAudio.ts`) не тронуты.
- ⚠ **Инцидент А: коммит A (шапка) вошёл в `d3b78ea` параллельной сессии.** Её `git commit` исполнялся в момент, когда мои правки `parents.tsx` лежали в общем индексе — изменения шапки (59 строк, только `parents.tsx`) оказались внутри её orientation-коммита. Правки полные (проверено `git diff HEAD` = пусто) и по файлу атомарны, но собственного хэша у коммита A нет. Разбор истории (reset их коммита) не делал — рискованно для их активной сессии. Владелец при желании может выделить `parents.tsx`-часть из `d3b78ea` отдельным cherry-pick. Последующие коммиты я делал только pathspec-коммитами (`git commit -- <файлы>`), инцидент не повторялся.

## Коммиты

| Коммит | Блок | Что |
|---|---|---|
| `d3b78ea`* | A | *правки шапки parents вошли в коммит параллельной сессии (см. «Инцидент А») |
| `8f32a32` | B | контраст: greenTextDark/goldTextDark/redTextDark/textOnAccent + новый токен `accentBlueDark` #1F6FD6 |
| `ff6d9f7` | C | a11y: radiogroup/radio + label + checked, свитчи мозаики с label/state, чекбоксы aria-checked |
| `f87c8aa` | D | шрифты ≥10 px на телефонах, радиусы через SIZES, hitSlop {8,8,4,4} на «Сбросить…» |
| `5a806a0` | E | подпись «…в игре „Найди букву“» + страж `parentsHeaderClean.test.ts` (12 ассертов) |

## Задача A — P1-1 + P2-1 (шапка + «Назад»)

- `topBarPadTop = r.s(isPhone ? 6 : 10)` (`isPhone = r.isSmall || r.isMobilePhone` — эталон memory.tsx:94), `topBarBtnH = r.s(r.isSmall ? 44 : 52)`, `topBarH = topBarPadTop + topBarBtnH + r.s(6)`; в шапке `paddingTop: topBarPadTop, paddingBottom: r.s(6)` (инлайн — `r` недоступен в модульном StyleSheet). `paddingVertical` в общие кнопки НЕ добавлен.
- Оба самодельных блока «Назад» (gate + настройки, TouchableOpacity-стрелка «←» 123 строки суммарно) → `<BackButton />`; `useRouter`-импорт удалён (стал не нужен). В самодельных стилях удалять было нечего — блоки были инлайн.
- Live (dist-parents, headless Chrome/CDP, профиль не делится с параллельной сессией):

| Роль | Было (ревью) | Стало | y «Назад» | y «Музыка» |
|---|---|---|---|---|
| 568×320 | bar 44, y 0 | **54** (5+44+5) | **5** ✅ | 5.8 ✅ |
| 844×390 | bar 52, y 0 | **64** (6+52+6) | **6** ✅ | 6.8 ✅ |
| 1024×768 | bar 52, y 0 | **68** (10+52+6) | **10** ✅ | 10.8 ✅ |
| 1440×900 | bar 62, y 0 | **81** (12+62+7) | **12** ✅ | 13.1 ✅ |

- Совпадает с trophies-таблицей (54/64/68/81). Стрелка ⊆ кнопке ✅, lineHeight ≥ fontSize ✅. Прыжок шапки idle ↔ тап 🎵: Δ 0 на всех ролях (gate и настройки).
- BackButton в DOM: **BUTTON, role="button", aria-label="Назад"**, 44/52 px, hitSlop 12 встроенный.
- Навигация «Назад» (реальный SPA-сценарий: меню → тап ⚙️ «Настройки для родителей» → gate → «Назад» → меню; настройки → «Назад» → меню): **работает** на обеих точках. Примечание к методике: прямой `Page.navigate` на `/parents` ломает SPA-историю expo-router (router.back() без push-истории — no-op) и harness-сервер отдавал 404 на `/` — оба артефакта харнесса устранены (маппинг `index.html`, сценарий через роутер).
- Портрет 320×568: жёсткого гейта больше нет — **мягкий OrientationHint** параллельной сессии (модалка «Лучше горизонтально» + «Продолжить», шапка parents смонтирована позади). Зафиксировано по факту; раскладка parents в портрете отдельно не версталась (правило нового AGENTS: проверка в портрете — при следующей волне при необходимости).

## Задача B — P2-4 (контраст)

Использованные токены (существующие имена из trophies-волны): `greenTextDark` #2E7D32, `goldTextDark` #8B6508, `redTextDark` #C0392B, `textOnAccent` #1F1F1F. Новый: **`accentBlueDark` #1F6FD6** (theme.ts, рядом с accentBlue; 4.88:1 на белом — ≥4.5 даже для мелкого; hue семьи accentBlue). `starDark` в прогрессе заменён на `goldTextDark` (3.25:1 — забракован в trophies-волне). `APP_THEME.success` в parents больше не используется (остался только фон `successBg`).

| Элемент | Было | Стало | WCAG live (computed) |
|---|---|---|---|
| Подпись выбранного радио/чекбокса | `success` на `successBg` — 2.50 | `greenTextDark` | цвет rgb(46,125,50) в DOM; на successBg — 4.61 ✅ |
| Значение «⭐ N» | `starDark` на белом — 3.25 | `goldTextDark` | rgb(139,101,8) в DOM ✅; на белой карточке 5.30 ✅ |
| «Сбросить весь прогресс» / «Сбросить прогресс мозаики» | `danger` на белом — 3.82 | `redTextDark` | rgb(192,57,43) на белом — **5.44** ✅ |
| «Войти» (белый на зелёном) | `surface` на `accentGreen` — 2.01 | `textOnAccent` | rgb(31,31,31) на rgb(107,203,119) — **8.19** ✅ |
| Пример «a × b» | `accentBlue` на белом — 2.95 | `accentBlueDark` | rgb(31,111,214) на белом — **4.88** ✅ |
| Стрелка «←» на градиенте — 1.96 | — | ушла с общим BackButton (белая стрелка на синем круге, эталон 9 экранов) | ✅ |

Прочие пары (проверены в ревью, не менялись): hints 5.10 на карточках / 4.59 на successBg, aboutText 4.61 на нижней точке градиента, topTitle 5.88, gateSubtitle 4.57 — все ≥ 4.5.

## Задача C — P2-2 / P2-3 / P2-5 (a11y)

| Элемент | Было (live DOM) | Стало (live DOM) |
|---|---|---|
| Ряды диапазона букв | DIV без role/label/state | `radiogroup` («Диапазон букв») + 4× `role="radio"`, label «Все буквы. 33 буквы — полный алфавит» и т.д., **aria-checked=true/false** по выбору ✅ |
| Свитчи мозаики | div+input оба без имени | «Всегда 2×2» / «Показывать подложку» + checked-state (input.checked + aria-checked) ✅ |
| Чекбоксы слогов | role+label, без состояния | + `accessibilityState={{ checked }}` + `aria-checked` (DOM: aria-checked true/false) ✅ |
| «Звук» / «Музыка» / кнопки сброса / «Войти» / MusicButton | были ок | не тронуты |
| `Speech.speak` | нет | нет (только `Speech.stop()` при выключении озвучки) |

Focus Tab / focus-ring: не прогонялся вживую (глобальный ring в +html.tsx — вне скоупа); порядок DOM логичный (шапка → секции сверху вниз), но это не равнозначно проверке фокуса — см. «Не проверено».

## Задача D — P2-6 + P3-1 + P3-2 (типографика, радиусы, тап-зоны)

- **Шрифты:** `sectionHint`/`radioHint`/`switchHint`/`aboutText` — `Math.max(10, r.s(…))`; live: 10/10/10/10 на 568×320 (было 10/9/9/9), 12/11/11/11 на 844, 14/13/13/13 на 1440 ✅. radioLabel/progressValue не тронуты (14+/15+ px).
- **Радиусы → SIZES:** рамка примера `r.s(20)`→`SIZES.radiusLg`, инпут `r.s(16)`→`SIZES.radiusMd`, «Войти» `r.s(24)`→`SIZES.radiusXl`, карточки (5 мест, var cardRadius)→`SIZES.radiusMd`, строки-радио (var rowRadius)→`SIZES.radiusSm`. Live: карточка 16 px, строки 12 px ✅. Исключения (зафиксировано): уголок чекбокса `r.s(6)` (мелкий контрол, нет токена 6), уголок иконки альбома `borderRadius: 4`, производные `radioSize/2`, `radioInnerSize/2` — не радиусы карточек (решение ТЗ D2: новые токены не создавать).
- **hitSlop** `{{ top: 8, bottom: 8, left: 4, right: 4 }}` на обеих кнопках «Сбросить…». Арифметика: визуал 41→57 / 48→64 / 58→74 px ≥ 44 ✅. Live-расширение зоны на web не подтверждено синтетическим кликом: RNW обрабатывает hitSlop в собственной responder-логике и DOM-зону не расширяет (elementFromPoint в 6 px ниже кнопки возвращает соседний DIV) — вживую проверяется только реальным тачем (см. «Не проверено»). Padding/высоту кнопок не менял.

## Задача E — P3-3 + страж

- Подпись: «Какие буквы показывать в играх» → **«Какие буквы показывать в игре „Найди букву“»** (live: текст в DOM ✅). Диапазон и правда влияет только на «Найди букву» (game.tsx:304 — единственный читатель `letterRange`).
- **Страж `src/components/parents/parentsHeaderClean.test.ts`** (ВНЕ `src/app/` — expo-router собирает тесты веб-чанками; grep по dist-parents — **0 вхождений**). 12 тестов:
  1. импорт + ровно 2 вызова `<BackButton />` / `<MusicButton />`; самодельных `router.back()` в шапке нет;
  2. нет paddingVertical в вызовах общих кнопок;
  3. контейнерный прижим: формулы topBarPadTop/topBarBtnH/topBarH + paddingTop/paddingBottom;
  4. 0 хардкод-hex (regex `#[0-9a-fA-F]{3,8}`);
  5. радиусы через SIZES (radiusLg/Md/Xl/Sm на месте, литералов `r.s(20|16|24)` в borderRadius нет);
  6. контраст-токены: нет `APP_THEME.success\b` (точная граница — `successBg` не считается), есть greenTextDark/goldTextDark/redTextDark/textOnAccent/accentBlueDark;
  7. radiogroup+radio+label+checked;
  8. свитчи мозаики с label+state;
  9. чекбоксы role/label;
  10. hitSlop + label обеих кнопок сброса;
  11. `Math.max(10, r.s(…))` ×3 (шрифты), нет `Speech.speak`;
  12. рамка волны: resetAllProgress/resetMosaicProgress/getStars/playSfx('toggle')/новая подпись — на месте.

## Проверки (после каждого коммита)

| Проверка | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | **0** (после A/B/C/D/E) |
| `npm.cmd run check` | exit 0 (3 известных предупреждения: сироты аудио ×2, cmd AutoRun cp1251) |
| `npx.cmd eslint` по изменённым файлам (parents.tsx, theme.ts, страж) | 0 ошибок / 0 предупреждений |
| `npm.cmd test` | **49/49 suites, 434/434** — включая parentsHeaderClean 12/12 и orientation-тесты параллельной сессии (зелёные, чинить не пришлось) |
| `npx.cmd expo export --platform web` → dist-parents | exit 0; grep `parentsHeaderClean` по dist — **0** (страж вне веб-сборки) |
| Live CDP (4 landscape-вьюпорта + портрет) | таблицы A/B/C/D выше; консоль — 0 ошибок приложения; сеть — 0 новых 4xx |

## Не проверено

- **Натив (Android):** ветки `r.isSmall` (web их не активирует — `deviceType: 'web'`), hitSlop/кнопки/шапка на нативе, TalkBack.
- **iframe Яндекса**, реклама, cloud sync (resetAllProgress → scheduleCloudSync — по коду).
- **Слух:** звучание `toggle` (fetch 200 + декод подтверждены в ревью; аудиовыхода у headless нет).
- **Реальный тач:** hitSlop-расширение зоны (RNW не отражает его в DOM — только арифметика + страж).
- **Focus Tab / focus-ring вживую.**
- **Скриншоты**; портрет — раскладка за мягким OrientationHint не версталась (новое правило AGENTS — отдельная волна при необходимости).
- reduceMotion вживую (по коду гейты: собственных анимаций у экрана нет; MusicButton/декор гейтятся внутри).

## Открытые вопросы (владельцу)

1. **Коммит A в чужом коммите:** правки шапки сидят внутри `d3b78ea` (orientation) — если важно раздельное история, выделить cherry-pick'ом; содержимое полное и корректное.
2. `successBg` как фон выбранной строки остался (контраст пары `greenTextDark` на нём 4.61 ✅); сам зелёный круг радио (`accentGreen` на successBg, графика ~1.9:1) не менялся — декоративный дублер aria-checked.
3. Уголок чекбокса `r.s(6)` и `borderRadius: 4` у иконки альбома остались литералами (токенов 6/4 в SIZES нет; новые создавать по ТЗ не стали).
