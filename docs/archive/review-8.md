# Восьмое сквозное ревью AlphabetKids (2026-10-31)

Ревьюер: агент. Роль — только проверка фактического состояния; **ни одной правки
в коде/ассетах/конфигах не сделано**. Все заявления документов проверены кодом,
`ffprobe`, MD5, `fs.existsSync` и живым прогоном веб-сборки (см. «Приложение»).

Не верилось ни README, ни `Audio2.md`/`Pictures.md` на слово: каждое «сделано»
проверено, расхождения выписаны. Находки Ревью 4–7 не переоткрываются как новые —
помечены «подтверждено, не закрыто».

---

## Резюме (1 страница)

- **Состояние: есть blockers/risks, ядро готово.** Сборка полностью зелёная
  (tsc 0, jest 68/68, check-env exit 0, `expo export` exit 0, lint 0/44).
  Рабочее дерево чистое (`git status` пуст, HEAD `7e679a3`).
- Счёт находок: **P0 — 0 в коде + 1 кандидат (политика конфиденциальности
  R4-01, вне репо — возможно, в карточке Яндекса); P1 — 0; P2 — 3;
  P3 — 6; INFO — 5** (+ переносы R4-01/R4-17/R6-08).
- **Сборка: ЗЕЛЁНАЯ.** R7-01 (P0) закрыт «вариантом B» — волна SFX
  **завершена и подключена** (коммиты `a038e07`, `1371284`, docs
  `ab0dcfb`/`11efedc`/`b170de5`), а не откачена: `B1` (откат `9080fb2`) остаётся
  в истории как точка возврата.
- Что критично до публикации:
  1. R8-01 — сплэш до сих пор **байт-в-байт логотип Expo** (MD5 `5EE5DB91…`
     у `splash-icon.png` и `expo-logo.png`) — виден старт-кадр веб-версии
     (R7-04, подтверждено, не закрыто).
  2. R4-01 — политика конфиденциальности: в репо упоминаний нет; вопрос к
     карточке Яндекса (Ревью 5 §5 п.8).
  3. Слух — SFX (39 новых mp3) и «спорные» слоги
     `mii/vii/ryu` никто не прослушивал (R7-14/R7-15, INFO — но именно
     прослушивание решает, «пищит ли»).
  4. R8-02 — «Панда» и «Пингвин» отдают одну картинку `p1.jpg`; «Лиса» —
     картинку Леопарда `l3.jpg` (R7-05/R7-06, подтверждено, не закрыто).
- Что можно отложить: README/AGENTS-утверждения о старых WAV (R8-04..R8-06),
  7 слов TTS (R7-09), озвучка чисел родительского гейта (R7-13),
  сироты ассетов (R6-08, koshka.mp3, forLive/, videos/words, logos/, tabIcons,
  templates) — Wave 2.
- Не проверено и почему: слух, драг-жесты RNGH (симулятора на Windows нет),
  SDK Яндекса вне iframe, VoiceOver/TalkBack, `analyze-sfx.js` неприменим к mp3.

---

## Сборка (этап 0 — главный фокус)

| Гейт | Результат |
|---|---|
| `tsc --noEmit` | **exit 0** (пустой вывод) |
| jest | **10 suites / 68 тестов — passed**, exit 0 |
| lint (ESLint flat) | **0 errors / 44 warnings** (baseline совпадает), exit 0 |
| `node scripts/check-env.js` | **exit 0**; 1 предупреждение «сирота» (`koshka.mp3`), 1 о CMD AutoRun |
| `expo export --platform web` | **exit 0**, 19 маршрутов, 17 экранных JS-чанков |

**R7-01 (P0): закрыт — вариант B (завершение).**
- `git status` пуст: ни изменённых, ни untracked.
- `assets/sounds/` — **39 рабочих mp3 + 7 старых wav-сирот** (см. R8-04):
  34 one-shot по 17 179 Б и 5 погодных по 241 205 Б.
- `SOUND_SOURCES`/`SoundName`/`SOUND_PARAMS` переписаны под новую волну
  (см. этап 3); `scripts/check-env.js` обновлён под «37 активных mp3».
- Проверка MD5: у всех 39 mp3 **хэши уникальны** — «куча файлов ровно одного
  размера» — это не копия одного файла, а 1.000 с CBR-раскройки.

---

## Верификация Wave 0 по Ревью 7 (этап 1)

| Утверждение | Файл | Как проверено | ✓/✗/⚠ | Комментарий |
|---|---|---|:-:|---|
| A1/R7-03: `expo.icon` не сирота, 3 файла, `ios.icon` | `Pictures.md:344-355`, `app.json:12` | Read + `Get-ChildItem -Recurse` | ✓ | 3 файла на диске (`grid.png` 53 681 Б, `expo-symbol 2.svg`, `icon.json` 780 Б), `ios.icon = ./assets/expo.icon` |
| A1/R7-11: `г-пример.jpg` (не `гпример`) | `assets/images/templates/` | glob | ✓ | `г-пример.jpg` на месте |
| A2/R7-07: README 186 слов / 155 слогов / 81+8 | `README.md:8,18,70,74,138,253` | git show + grep | ✓ | сверка: `186`, `155`; `89 слов = 81 MAIN + 8 EASY` (строка 138) |
| A2: запись дневника 2026-10-30 | `README.md` | git show | ✓ | раздел «Интегр …» от 2026-10-30 (строки 2200-2208) |
| A3/R7-08: AGENTS 5-й канал, `Audio2/Pictures` | `AGENTS.md:145,340` | grep | ✓ | правило 21: `syllableChannel`/`SYLLABLE_AUDIO`/`playSyllableSound` |
| A4/R7-10: `.gitignore` forLive | `.gitignore:48-49` | read + `git ls-files` | ✓ | `assets/videos/forLive/`; `git ls-files` — 0; exe (63 MB) остался на диске, не в git |

**A2 ⚠ оценка**: README был исправлен под состояние «до»
SFX-волны, и в той же волне устарел в другом месте — строка 69 теперь противоречит
строке 8 (см. R8-05).

---

## Верификация P1/P2 по Ревью 7 (этап 2)

| ID | Пункт | Как проверено | ✓/✗/⚠ | Итог |
|---|---|---|:-:|---|
| R7-01 | P0 рабочее дерево | tsc/jest/check-env/export + `git status` | ✓ | закрыт (B) |
| R7-02 | 18 SFX подключены | `audioEngine.ts`/`sounds.ts`/экраны (см. этап 3) | ✓ | закрыт |
| R7-03 | Pictures.md expo.icon | read | ✓ | закрыт (A1) |
| R7-04 | splash = expo-logo | `Get-FileHash -MD5` | **✗** | **не закрыт** → R8-01 |
| R7-05 | Панда/Пингвин | read `trace-letter.tsx:89,93` | **✗** | **не закрыт** → R8-02 |
| R7-06 | Лиса = Леопард | read `trace-letter.tsx:85` | **✗** | **не закрыт** → R8-03 |
| R7-07 | README-числа | grep | ✓ | закрыт (часть устарела — R8-05) |
| R7-08 | AGENTS 5-й канал | grep | ✓ | закрыт |
| R7-09 | 7 слов вслух | grep `letterAudio.ts` | **✗** | **не закрыт** → INFO (решение владельца, Wave 2) |
| R7-10 | forLive untracked/63 MB exe | `.gitignore`+`git ls-files` | ✓ | закрыт (A4) |
| R7-12 | `slogi/koshka.mp3` сирота | диск + check-env | ✓/⚠ | осталась (INFO, решение владельца не принято; check-env ссылается на `Audio2.md`, примечание 2) |
| R7-13 | числа мат-гейта не озвучены | read `parents.tsx` | **✗** | **не закрыт** → P3 (Wave 1) |
| R7-14 | `mii/vii/ryu` на слух | диск + `syllableAudio.ts` | ⚠ | файлы `ми/ви/ры.mp3` так и не появились — внеочередные мапы остались; **прослушивания нет** |
| R7-15 | 18 WAV «разные на слух» | MD5 + `analyze-sfx` | ⚠ | теперь 39 mp3 с уникальными хэшами; аудиторского слуха нет — **INFO остаётся** |

## Этап 3 — SFX-волна (R7-02 завершён владельцем) — проверка по существу

| Проверка | Факт | ✓/✗/⚠ |
|---|---|:-:|
| Количество файлов | 39 mp3: 34 one-shot (17 179 Б) + 5 погодных 15.000 с (241 205 Б); **MD5 все разные** | ✓ |
| Формат | Чистый mp3 (Lavf CBR ~137 kbps, 44.1 кГц, stereo, duration ровно 1.000 с / 15.000 с), не mp3-в-wav | ✓ |
| Группы вариантов в `SOUND_SOURCES` | 9 групп: win×2, pop×2, hiss×3, chomp×2, lightning×2, rainbow×2, slide×2 (slide+slide4), step×3, whoosh×3; одинокие click/correct/wrong/star/bonk/explosion/big_bomb/bonus/magic/toggle/pet | ✓ |
| Случайный выбор варианта | `playSound`: `Math.floor(Math.random() * list.length)` по буферам ключа; `pendingSound = { key, opts }` без выбора варианта — не «залипает» | ✓ |
| `SOUND_PARAMS` | один `PlayOpts` на ключ; разброс итога внутри группы ≤ 1.7 dB; `volume` — абсолютный gain (0..1, кламп в `startSource`), `rate` = 1 у всех; исходный разброс >2 dB — массив `PlayOpts[]` (chomp, rainbow, slide, step, whoosh) | ✓ |
| `SoundName` | +13: hiss, chomp, step, whoosh, pet, slide, toggle, explosion, big_bomb, bonus, magic, lightning, rainbow; `AUDIO_KEYS` 1:1 (20 имён → 20 ключей) | ✓ |
| Вибрация | toggle/hiss/chomp/pet/slide → Light; step/whoosh → нет; explosion/magic/lightning/rainbow → Medium; big_bomb → Heavy; bonus → Success; click/correct/star/wrong/win/pop/bonk — прежние | ✓ |
| `SOUNDS_AUDIT.md` | Итерация 5 (2026-10-30): таблица файл×Mmax×gain×итог×цель, метрики по ffprobe ebur128, честно зафиксировано «`analyze-sfx.js` на mp3 неприменим» | ✓ |
| `scripts/analyze-sfx.js` к mp3 | неприменим (RIFF-only), не тронут — как и озвучено в брифе | ⚠ замеров «пищит >2 кГц» по новым файлам выполнять нечем |
| Интеграция в экраны | snake (chomp/hiss/pet/step каждый 3-й + 5 погодных лупов, fog — файла нет, тихо), match3 (explosion/big_bomb), mosaic (slide), bubbles (magic/lightning/rainbow), build-word/-sentence (whoosh + bonus через 600 мс), parents/parent-zone (toggle) — построчные правки, сигнатура `playSfx(name)` не менялась | ✓ |
| Погодные лупы | `playLoop(file, WEATHER_LOOP_VOLUME[key])`, громкости выровнены по Mmax к −28 LUFS; `fog: null` — тихий no-op | ✓ |
| Сироты | `slide2/slide3.mp3` (−34.5/−48.2 LUFS) вне группы, кодом не используются; `fog` файла нет | ⚠ решение владельца задокументировано |
| Бэкап | `~/backup/sounds-2026-10-30/` — 39 файлов 1.71 MB (по `docs/wave-0-r7-report.md`; за пределами репо, агентом не открыт) | ⚠ |
| Предзагрузка на старте | Живой прогон: при первом тапе по «А» сеть увидела 37 SFX + music_01/02 + `bukvi/A.mp3` + `actions/najminakartinu.mp3` + `bukvi/words/arbuz.mp3` — все HTTP 200 | ✓ |

**Микровые находки этапа 3** — в таблице находок: R8-07 (step.mp3 ~1 с
непрерывного шума), R8-08 (`weather_sunny` хвост ~1.5 с тишины в 15-с лупе),
R8-09 (37 mp3 ~1.7 МБ предзагружаются в первом кадре).

---

## Находки по этапам

### Этап 4. Данные и ассеты
- 33 буквы (`bukvi/`), 33 (`styhi/`), 186 слов (`bukvi/words/`), 87 фраз
  (`actions/`), 155 слогов (`slogi/`), 10 трека (`music/`) — счёт по диску
  совпадает с картами; `check-env` exit 0.
- `slogi/` = 156 файлов (155 в `SYLLABLE_AUDIO` + сирота `koshka.mp3` — R7-12).
- `letters` ffprobe: 0.40–1.28 с (заявления совпали); words: 0.48–1.68 с.
- m4a: **не вернулся** (0 файлов в `assets/{audio,sounds}` и в `dist` — только
  mp3).
- Сироты против «стихи-конвенции»: `h.mp3`/`c.mp3` в `styhi/` — НЕ сироты, это
  Х/Ц по конвенции папки (33/33, map сопоставима).
- `events/originals/` — 9 файлов 5.85 МБ, tracked (Wave 2 ✓).
- Zaitsev/missing/sentence/snake/mosaic целостность — jest: слоги добываются в
  слова (buildWords), предложения 25 составлены из 3 баз (`buildSentences`),
  счёт тестов 68/68.
- 784 `require()` в src — **0 несуществующих целей** (2 «миссинга» — комментарии:
  `snake_bg.mp3` TODO и `'assets/images/words/...'` в zaitsevData — образец в
  doc-комментарии).

### Этап 5. Картинки
- `splash-icon.png` — MD5 `5EE5DB91D59518C45EBCC99A2F5AFC57` = `expo-logo.png`.
  **R7-04 не закрыт**, R8-01.
- `expo.icon/` — 3 файла, `ios.icon` подключён (A1 ✓).
- `assets/icons/` — 6 JPG, в git интегрированы commit `7e679a3` (Pictures.md ещё
  называет их untracked — R8-10, P3).
- Прочие набор-orphan не тронуты (решение владельца) — только перечислено:
  `videos/words/` 34 JPEG 2.29 MB, `logos/` 8 (1.2 MB), `templates/` 4
  (+ г-пример.jpg), `tabIcons/` 6 (2 KB), `events/originals/` 9 (5.85 MB),
  `forLive/` 63 MB exe + 8 тестовых mp4 (вне git).
- идentical-дублей другой значимой пары не найдено (все 39 SFX-mp3 и ключевые
  картинки имеют уникальные MD5).

### Этап 6. Здоровье кода
- `git status` чисто; `git ls-files src` — соответствует HEAD.
- `Alert.alert` — 0 вызовов (только doc-comments) ✓.
- Hex-цвета в проекте — только в `src/utils/theme.ts` (+ 2 сравнения в
  комментариях studyColors/PremiumLockModal) ✓.
- `setTimeout` — 74 точек; везде с рефами/очисткой, как и в Ревью 4 (подтверждено,
  не новое). `useTimers().schedule` по-прежнему в study/missing-letter.
- `Speech.speak` — все 18 экранов импортируют `{ Speech } from '../utils/speech'`
  ✓ (тумблер озвучки уважается; прямой `from 'expo-speech'` — 0).
- console.* — 44 (`warn` 29, `log` 9, `error` 6) — в yandex/cloudSave/audioEngine/
  errors/musicPlayer/analytics/ads (R6-13, подтверждено).
- TODO — 33 строки (31 в missing-letter — «нет картинок», 2 в snake —
  `snake_bg.mp3` (файла нет) и `weather fog`).
- `wc -l top-5`: snake 5064, trace-letter 3272, match3 2474, build-word 1995,
  build-sentence 1841 — R4-10 подтверждено (файл разрастается).
- Жёсткие правила: `expo-audio`/`expo-av`/`google-mobile-ads` — нет в
  package.json; `react-native-audio-api 0.13.6` ✓; React Compiler выключен
  (`app.json` → `experiments.reactCompiler: false`, eslint-правила off) ✓.
- `playWordSound`/`playLetterSound`/`playActionSound` — 12 экранов
  (`build-sentence`, `build-word`, `game`, `match3`, `memory`, `missing-letter`,
  `mosaic`, `snake`, `study`, `word-album`, `zaitsev-cubes`) — соответствие
  таблице AGENTS ✓. `playSyllableSound` — build-word + zaitsev-cubes ✓.
- `hasUserGesture()` — 5 экранов + в `voiceSequence` ✓ (prefetch-молчание
  правило 15 живо).

### Этап 7. Путь пользователя — живой прогон (веб)
Открыт `dist/` на http://localhost:8088 через настольный браузер Chrome.
Экраны: **17/17 монтируются чисто** — 0 ошибок, 0 предупреждений в консоли
(кроме общих RN-web warnings вида `useNativeDriver` — известные).
- Меню: ежедневная «С возвращением! 1 день подряд» открылась, «Забрать +1 ⭐»
  закрыла модалку, счёт ⭐ инкрементировался.
- `study`: тап по «А» → сеть увидела цепочку `bukvi/A.mp3` →
  `actions/najminakartinu.mp3` → `bukvi/words/arbuz.mp3` — все HTTP 200.
  Кадр 1 (скриншот) — модалка ежедневной награды; кадр 2 — сетка 33 букв рендерится,
  FilterBar «Все/Гласные/Согласные», «Показать все», 💡-подсказка.
- Route smoke: 14 маршрутов последовательно (build-word, zaitsev-cubes, bubbles,
  mosaic, match3, trace-letter, missing-letter, game, build-sentence, memory,
  parents, trophies, word-album, parent-zone) — 0 сообщений консоли.
- Гейт «не проверено»: drag мозаики (RNGH), реальные победные цепочки
  build-word/zaitsev-cubes, живые погодные лупы snake — синтетикой не воспроизводятся.

**Аудио-подраздел:** тап по букве подгружает 5 коротких файлов, «случайный
вариант» не проверен живым звуком (нет слуха). Подтверждено: **37 SFX в
стартовой предзагрузке** до первого тапа (и `slide2/slide3` отсутствуют) —
появление каждого HTTP 200.

### Этап 8. Производительность
- `dist/` total **60.78 МБ** (R4 измерял 55–58; первый кадр стабильный).
- Стартовый набор JS (`__common` + `entry` + `index` + `_layout` ~19 КБ):
  raw **2 583 КБ / gzip 594 КБ** (Ревью 6: 2515/581 → +68 КБ/+2.7% — прирост от
  кода SFX-вариантов и интеграции; не регрессия).
- Чанки экранные: snake 102 КБ, bubbles 66 КБ, trace-letter 58 КБ,
  zaitsev-cubes 50 КБ, match3 49 КБ, build-sentence 46 КБ, study 46 КБ,
  build-word 36 КБ, index 35 КБ, missing-letter 33 КБ, mosaic 30 КБ, memory 27 КБ,
  game 22 КБ, trophies 17 КБ, parents 20 КБ, parent-zone 14 КБ, word-album 6 КБ.
- Ассеты в dist: mp3 541 файлов / 27.5 МБ; mp4 38 / 14.6 МБ; jpg+jpeg 79 / 15.1 МБ;
  png 22 / 0.04 МБ. **slide2/slide3 не в бандле** (кодовая сирота — именно
  требуемое поведение).
- `_common` по-прежнему включает RNSVG (R4-05, подтверждено).
- `musicPlayer.ts`: `evictAround`, `startToken` и таймер-невалидация на месте
  ✓; живой прогон подтвердил в памяти только music_01 + music_02.
- `audioEngine.ts`: `activeSources` чистится в `onEnded` + `disconnect()` для
  source+gain ✓; `stopAllSounds` проходит по `activeSources` и гасит все 5
  каналов ✓; `pendingSound` хранит **key + opts**, не буфер ✓.
- 5 каналов (`letter/word/action/rhyme/syllable`) — по одному источнику каждый:
  новые вызовы обрывают только «своих» ✓.
- `pendingSound` один слот: быстро-тап «SFX-A» и «SFX-B» до `initialized`
  оставит только последний запрос — известная INFO-находка
  (R8-15; для asset-каналов применён другой механизм: они дожидаются
  `initAudio()`, теряются только SFX).
- snake `useFrameCallback` — завершается при `tickEnabled=false` (извлечь
  количество кадров в фоне вне живой сессии нельзя; кодоструктура правильная).

### Этап 9. Доступность
- `accessibilityRole` — 120, `accessibilityLabel` — 148 строк по src ✓ (крупный
  запас, как и прежде).
- Покрытие неровное, подтверждено R4/R6: `game.tsx` onPress 8 / role 1,
  `trophies.tsx` 4/1, `bubbles.tsx` 6/4 (поле ловит жесты PanResponder'ом) и т.д.
- HitSlop/мин-тاپ — `responsive.ts` проверено jest (68 тестов) ✓.
- Контрастные решения LetterCell/memory/build-word НЕ тронуты (решение
  владельца, Ревью 3) ✓.
- Цвет как единственный сигнал — исследование в Ревью 4; изменений нет.
- Reduce-обработка — механизм в `utils/motion.ts` сохранён (не проверялся
  живым прогоном — системная настройка Windows).

### Этап 10. Готовность к публикации на Яндекс Играх
- `+html.tsx`: `/sdk.js` — относительный, не подключается вне iframe/домена
  Яндекса ✓; `boot-splash` в разметке ✓; мобильные запреты
  (`user-scalable=no`, `overscroll-behavior: none`, `touch-action`) на месте ✓.
- `_layout.tsx`: `initYandexSDK()` — после `booted` (после cloud-бутстрапа);
  `markGameReady()` — без rAF таймеров ✓; `setGameplayScreen(GAMEPLAY_ROUTES.has(route))` —
  12 маршрутов ✓ (`zaitsev-cubes` в наборе, актуально).
- Рекламные паузы: `pauseAudio('ad') + Speech.stop() + pauseMusic()` на `onOpen`,
  `resumeAudio('ad') + resumeMusic()` на close/error ✓ (в `yandex.ts`); `wasShown`
  учитывается (`resolve(wasShown !== false)`) ✓.
- Cloud save: `getPlayer()`-кэш, `setData(_, flush)`, лимиты в комментариях ✓.
- **`fetch`/`XMLHttpRequest`/`axios` в проекте — нет сторонних HTTP-вызовов**
  (только expo-asset для decodeAudioData и SDK платформы) ✓. PII/имя/возраст/email — нет ✓.
- **Политика конфиденциальности (R4-01) — P0-кандидат**: в репо никаких
  упоминаний (grep `конфиденц|политик|privacy` — 0); вопрос вне зоны репо
  (карточка Яндекса).
- Родительские гейты: `parents.tsx` (математика, `KidAlert`) + `parent-zone.tsx`
  (звёзды×3, PIN не считается) ✓.
- `android/` — R4-02: статус «стейл prebuild 2026-10-22», после SFX-волны
  НЕ пересобирался (дерево нетронуто). Пересборка не была нужна; вопрос
  владельцу в момент публикации (`versionCode 1`, `package ru.alphabetkids.app`).
- `app.json`: version 1.0.0, icon, splash, ios.icon, adaptive — на месте ✓.
- `_sitemap.html` ПРИСУТСТВУЕТ в prod-экспорте → R4-17 подтверждено, не закрыто.
- Вес ассетов не хуже Ревью 5/6 (музыка 9.39 МБ на 10 треков, видео 16.25 МБ
  (33 буквы 12.04 + 9 событий 4.21), картинки 15.1).

### Этап 11. Безопасность и утечки
- «Тихих» catch достаточно и все оправданы (haptics, узлы, реклама); в
  `playAssetOn`/`playSound` декод в try/catch с `console.warn` ✓.
- `AsyncStorage` ключи — только `@alphabet_*`; PIN не хранится (гейт «3 звезды») ✓.
- `cloudSave.ts` — `flush` только при особых событиях (по коду + тесты cloudSave 5/5) ✓.
- `pendingSound` — не держит буфер ✓ (R8-15 — «залипания» варианта нет).
- `musicPlayer.ts` — все `setTimeout` с startToken ✓.
- 5 каналов + луп-источники корректно гасятся в `stopAllSounds` ✓.
- Бэкап 39 mp3 — вне репо, недоступен агенту (заявление отчёта; нельзя подтвердить).
- **R8-04**: `assets/sounds/` — 7 старых WAV остаются tracked. Гит-история:
  click.wav/star.wav/wrong.wav удалены (`52ee8ce`), но `click_v4.wav`,
  `star_v2.wav`, `wrong_v3.wav` (и 4 «обычных» wav) — **ни разу не удалялись**;
  они на диске и в HEAD. Заявления README:8, SOUNDS_AUDIT.md:17 и коммит
  a038e07 («удалены владельцем») — **не соответствуют факту** (P2, решение
  за владельцем: удалить из git или переписать заявления).

### Этап 12. Точность документации
| Проверка | Как | Итог |
|---|---|:-:|
| README «12 игровых режимов», «13 кнопок», «17 экранов» | счёт `src/app/*.tsx` | ✓ 17 маршрутов, 12 «игр» + word-album/trophies/parents |
| README «Стек»: 186 / 155 / 81+8 | grep + счёт по дискам | ✓ (186 require + jest) |
| README запись 2026-10-30 | git show `11efedc` | ✓ |
| README:69 «SFX не подключена, откат к WAV» | read | **✗** — противоречит README:8 и факту (R8-05) |
| AGENTS «Звук»-раздел, правила 3/14/15/17/19 | read | ⚠ **устарел**: `7 WAV`, `click_v4`-имена, `generate-sfx.js` не производит текущие файлы, «82 клика» — реально 79 (R8-06) |
| AGENTS правило 21 (5 каналов) | read | ✓ |
| Audio2.md | grep + read | ✓ актуальна (186/155, `koshka.mp3` описан в примечании 2) |
| SOUNDS_AUDIT.md итерации 4 и 5 | read | ✓ итерация 5 актуальна по замерам; §1–§3 оставлены как история |
| docs/sfx-new-integration.md | read | ✓ главный документ по SFX-волне; фраза «удалены владельцем» — одна из ошибок (R8-04) |
| docs/wave-0-r7-report.md, docs/review-7.md | read | ✓ есть, «B2 подключены» в резюме — совпало с проверкой |
| docs/letters-audio-integration.md — R6-02 | grep | ✓ «недостижима» заменено на «достижима через ДОМ» (README:2092) |
 | Записи за 2026-10-31 | git log | работы в репо после 30.10 18:49 (`7e679a3`) не было — записи за 31.10 и не должно быть |
| `docs/music-sources.md` (10 VBR ~62–93 kbps), `docs/video-sources.md` | read (не заново мерить) | ✓ заявленные параметры соответствуют прошлым замерам |

### Этап 13. Аудит после SFX-волны
- Группы вариантов (9 групп / 21 файл-вариант) — сверено кодом ✓, числа
  `docs/sfx-new-integration.md` сходятся с диском (**39 = 32 подключённых
  файла + slide2/slide3 сироты + 5 погодных**).
- `Math.random()` (не `crypto`) — правильно для игры ✓.
- `pendingSound` хранит `key`+`opts` — выбор варианта заново при replay ✓.
- «`step` каждый 3-й шаг» — подтверждено (`% 3 === 0`); при шаге 380–450 мс
  интервал между звуками 1.14–1.35 с, **а step-файл 1.000 c без хвоста тишины** —
  на слух может «слипаться» в непрерывный шум (R8-07, P3 — за владельцем).
- Погодные лупы — отдельный канал `playLoop`, громкости индивидуальны ✓;
  `weather_sunny` хвост ~1.5 с тишины (R8-08).

---

## Таблица находок

| ID | Sev | Area | Файл:строка | Доказательство | Предлагаемое действие | Wave |
|---|---|---|---|---|---|---|
| R8-01 | P2 | загрузка | `assets/images/splash-icon.png` | MD5 = `expo-logo.png` = `5EE5DB91D59518C45EBCC99A2F5AFC57` (228×213, 3 KB) — сплэш по-прежнему логотип Expo (R7-04, не закрыто) | Напомнить решение: свой сплэш + `app.json:expo.splash.image` | 1 |
| R8-02 | P2 | ревью-трек | `src/app/trace-letter.tsx:89,93` | «Панда» и «Пингвин» = `p1.jpg` (одна картинка отдаётся на оба задания); файл `panda.jpg` отсутствует (R7-05) | Назначить `p1` → Пингвин, завести `panda.jpg` | 1 |
| R8-03 | P3 | ревью-трек | `src/app/trace-letter.tsx:85` | «Лиса» = `l3.jpg` (картинка Леопарда) (R7-06) | `fox.jpg` или переименовать задание | 2 |
| R8-04 | P2 | SFX-гигиена |`assets/sounds/*.wav`, README:8, SOUNDS_AUDIT:17, `a038e07` | 7 старых WAV (**click_v4, star_v2, wrong_v3** + win/correct/pop/bonk) — живы и tracked; заявления «удалены владельцем» — неверные (история: удалены только click/star/wrong.wav в `52ee8ce`) | Решение владельца: удалить из git (`git rm`) или переписать заявления; AGENTS пр.19 требует один источник правды | 0/1 |
| R8-05 | P3 | doc | README.md:69 | «волна SFX mp3 …пока **не подключена** …откат к WAV» — строка устарела (противоречит README:8) | Обновить абзац «Структура» | 0 |
| R8-06 | P3 | doc | AGENTS.md:80,299-320 (правила 3/14/15/17/19/20) | «WAV в sounds/», «7 файлов», `click_v4`-имена, правило 20 «generate.js производит набор» — теперь внешняя mp3-генерация; «82 клика» — фактически 79 | Обновить «Звук»-раздел и правила 15/17/19/20 под mp3-реальность (счёт повторять по grep) | 0 |
| R8-07 | P3 | SFX звучание | `assets/sounds/step{,2,3}.mp3`, `snake.tsx:3657` | 3 файла — непрерывный ~1.000 с шум (нет хвоста тишины); играет каждый 3-й шаг (380–450 мс → каждые 1.14–1.35 с) — риск «непрерывного шороха» | Прослушать владельцу; при «бзз» — укоротить файлы/тонировать | 1 |
| R8-08 | INFO | SFX loop | `assets/sounds/weather_sunny.mp3` | хвост ~1.47 с тишины в 15-с лупе → «провал» фона каждые 15 с | Прослушать; отрезать хвост (owner) | 2 |
| R8-09 | INFO | нагрузка старт | `audioEngine.ts:332-349` | +37 mp3 ~1.71 МБ предзагружаются в `initAudio` помимо голоса | Считать осознанным (mp3 уже сжаты); на slow-3G метриковать «первый кадр» | 2 |
| R8-10 | P3 | doc | `Pictures.md:28` (сводка) | сводка называет `assets/icons/` «6 (untracked)», реально committed (`7e679a3`) | При следующей сверке перечислить | 2 |
| R8-11 | INFO | doc | `src/app/_layout.tsx:65` | комментарий «предзагрузка WAV» → давно mp3 | Косметика комментариев | 2 |
| R8-12 | P3 | a11y | `src/app/parents.tsx` (мат-гейт) | числа мат-гейта не озвучиваются (R7-13) | Добавить TTS числа или mp3-цифры | 1 |
| R8-13 | INFO | озвучка | `src/utils/letterAudio.ts`, `src/data/buildWords.ts` | 7 слов MAIN всё ещё TTS: вишня/ложка/чашка/пчела/кролик/лягушка/подарок (R7-09) | Следующая волна записи (`Audio3?`) + расширить `WORD_AUDIO` | 2 |
| R8-14 | INFO | слух | `syllableAudio.ts:46,97,133` (`mii/vii/ryu`), SFX 39 mp3 | «на слух» никто не проверял (R7-14/R7-15) — агент не может | Прослушивание владельцем (план в «Не проверено») | 1 |
| R8-15 | INFO | sound engine | `audioEngine.ts:447-449` | `pendingSound` — 1 слот: 2 SFX-тапа подряд до `initialized` оставят только последний (asset-каналы сами дожидаются `initAudio` и не теряются) | При желании — очередь ключей | 2 |
| R4-01 (перенос) | P0-кандидат | площадка | весь репо | `конфиденц/политик/privacy` — 0 упоминаний (Р5 §5 п.8: возможно, в карточке Яндекса) | Проверить карточку Яндекса вне репо | 0 |
| R4-17 (перенос) | P3 | web | `dist/_sitemap.html` | файл присутствует в прод-экспорте | Вариант: отключить sitemap или принять | 2 |
| R6-08 (перенос) | INFO | assets | `assets/videos/words/` | 34 JPEG-сироты (2.29 MB), не в бандле | Решение владельца | 2 |

---

## Что закрыто с прошлого ревью

- **R7-01 (P0)** — закрыт (вариант B: завершение SFX-волны, 39 mp3, см. этап 3).
- **R7-02 (P1)** — закрыт (13 новых SoundName, 9 групп вариантов, интеграция
  в 9 экранов, SOUNDS_AUDIT итерация 5).
- **R7-03 / R7-11** — закрыты (A1)/Wave 0.
- **R7-07** — закрыт (A2), с оговоркой устаревшей строки README:69 (R8-05).
- **R7-08** — закрыт (A3)/Wave 0.
- **R7-10** — закрыт (A4)/Wave 0 (.gitignore + `git ls-files` = 0).
- **R6-02** — закрыт («недостижима» → «достижима», README:2092).
- **Частично закрыты и остались INFO/P3:** R7-09, R7-12, R7-13, R7-14, R7-15.
- **Подтверждено, не закрыто (R4–R7):** R4-01 (P0-кандидат вне репо), R4-02
  (android-стейл), R4-10 (snake 5064 строк), **R4-17** (`_sitemap` — присутствует),
  R6-08 (34 JPEG-сироты), R6-10 (описание mp3/ffmpeg в README — не сверялось
  заново), R6-13 (console.* 44),
  R7-04 (**splash = expo-logo** → R8-01), R7-05/R7-06 (R8-02/R8-03).

## Что не проверено и почему

- **Слух** (голос, слоги, SFX, варианты, шаг-фон, погодные лупы, `mii/vii/ryu`,
  «пищат ли» молнии/whoosh/step) — у агента нет слуха; все решения остаются за
  владельцем (R7-15/R8-07/R8-08/R8-14).
- **Живой прогон победных цепочек** (drag мозаики RNGH, кубики Зайцева,
  карточка победы snake) — RNGH-жесты и «съесть все буквы в реальном
  времени» воспроизводятся только пальцем; синтетика click/mouse не дотягивает
  до жестов.
- **Нативные платформы** (Android/iOS: expo-speech голоса, haptic-отклик,
  VoiceOver/TalkBack, реакция `android/` на SFX-wave не пересобиралась) —
  симулятора нет, оценено по коду и исходникам.
- **Яндекс Games SDK живой** (`window.YaGames` вне iframe отсутствует) —
  реклама/ready/GameplayAPI проверены по коду и fallback-веткам; то же для
  лимитов/квот платформы.
- **rAF замирает в скрытом окне браузера** — Reanimated в автоматизации стоит в
  стартовом кадре; «живость» анимаций не оценивалась.
- **`speechSynthesis.cancel()` → `onStopped`** в браузере без голосов — не
  подтверждается; в коде страховка 30 c.
- **`analyze-sfx.js`** — падает «не WAV» на mp3, что задокументировано; числа
  >2 кГц по новым файлам не пересчитать без перекодирования (запрещено правилами).
- **`android/` prebuild** после mp3-волны — не воспроизводился
  (натив-сборка для этой машины требует правки реестра; не разрешено).

---

## Приложение: замеры

### Этап 0 — гейты (все — на HEAD `7e679a3`, `git status` пуст)
| Гейт | Значение |
|---|---|
| tsc | exit 0 |
| jest | 10 suites / **68 passed** / 0 fail (7.11 c) |
| eslint | 0 errors / **44 warnings** (baseline), 3 fixable |
| check-env | exit 0; ⚠ сирота `koshka.mp3`; ⚠ cmd AutoRun |
| expo export web | exit 0; 19 маршрутов; **17** экранных чанков |

### dist/ по чанкам (raw)
| Чанк | KB |
|---|---:|
| `__common` | 1486 |
| `entry` | 1063 |
| snake | 102 |
| bubbles | 66 |
| trace-letter | 58 |
| zaitsev-cubes | 50 |
| match3 | 49 |
| build-sentence | 46 |
| study | 46 |
| build-word | 36 |
| index | 35 |
| missing-letter | 33 |
| mosaic | 30 |
| memory | 27 |
| game | 22 |
| trophies | 17 |
| parents | 20 |
| parent-zone | 14 |
| word-album | 6 |
| **стартовый набор (entry+__common+index+layout)** | **2583 raw / 594 gzip** |

Итого dist: **60.78 МБ**; mp3 541 (27.5 МБ), mp4 38 (14.6 МБ),
jpg/jpeg 79 (15.1 МБ), png 22 (0.04 МБ). `slide2/slide3` — не в dist.

### Размеры папок ассетов
| Папка | Файлов | Размер |
|---|---:|---:|
| `assets/audio/bukvi` | 33 | 0.56 МБ |
| `assets/audio/bukvi/words` | 186 | 3.70 МБ |
| `assets/audio/actions` | 87 | 3.26 МБ |
| `assets/audio/styhi` | 33 | 6.45 МБ |
| `assets/audio/slogi` | 156 (155+1 сирота) | 2.51 МБ |
| `assets/audio/music` | 10 | 9.39 МБ |
| `assets/sounds` | 39 mp3 + 7 wav | 1.92 МБ |
| `assets/images/words` | 79 | 15.13 МБ |
| `assets/videos` (буквы) | 33 mp4 | 12.04 МБ |
| `assets/images/events` (+originals 9) | 9 (+9) | 4.21 МБ (+5.85) |
| `assets/videos/forLive` | 1 exe + 8 mp4 | **63.1 МБ** (не в git) |

### ffprobe (выборочно + весь новый набор)
- SFX-набор: **39/39 mp3**; one-shot длительность 1.000 c (CBR ~137 kbps,
  44.1 кГц, stereo), погоды 15.000 c (128 kbps). Хэши все уникальны.
- буквы: 0.40–1.28 c; слова: 0.48–1.68 c.
- m4a: **не вернулся** (0 в assets и dist).
- «активная часть» (до хвоста тишины, ffmpeg silencedetect −50 dB): step{,2,3}
  ≈ 1.00 c (без хвоста); click ≈ 0.13 c; slide ≈ 0.27 c; toggle ≈ 0.49 c;
  whoosh2 ≈ 0.50 c; star 0.60 c; correct 0.62 c; pop 0.68 c; bonk 0.69 c;
  pet 0.77 c; explosion 0.78 c; wrong 0.82 c; chomp 0.83 c; win 0.85 c;
  magic 0.86 c; hiss2/3 ≈ 0.92 c; big_bomb/chomp2/lightning×2/hiss 1.00 c.
- weather_sunny: активная часть 13.53 c (хвост 1.47 с тишины), остальные 4 — 15.00 c.

### Список TODO/FIXME (только `src/`)
- `missing-letter.tsx` ×31 — «нет картинки» (по слову).
- `snake.tsx:534` — `snake_bg.mp3` (файла нет); `snake.tsx:541` — погодный mp3
  «положить бесшовные лупы» — частично закрыто (5 погод подключено, fog нет).
- `sounds.ts:39` — комментарий «TODO 3.2 закрыт» (история).

### Список сирот в assets (перечислено, не удалять)
- `assets/videos/words/` — 34 JPEG (2.29 МБ)
- `assets/images/logos/` — 8 (1.2 МБ)
- `assets/images/templates/` — 4 (0.14 МБ) + г-пример.jpg
- `assets/images/tabIcons/` — 6 (2 KB)
- `assets/images/events/originals/` — 9 (5.85 МБ, tracked by design)
- `assets/audio/slogi/koshka.mp3` — 1 (R7-12)
- `assets/audio/music/originals/` — в `.gitignore`
- `assets/videos/forLive/` — exe 63 MB + 8 mp4 (не в git)
- `assets/sounds/*.wav` — 7 (tracked; R8-04)
- `assets/sounds/slide2.mp3`, `slide3.mp3` — 2 (mp3-сироты, решение владельца)

### Список SFX-файлов «используется / не используется»
| Файлы | Использование | Примечание |
|---|---|---|
| click, correct, wrong, star | `SOUND_SOURCES` (по 1 файлу) | |
| win, win2 / pop, pop2 | группы ×2 | |
| hiss{,2,3}, step{,2,3}, whoosh{,2,3} | группы ×3 | step — каждый 3-й шаг |
| chomp{,2}, lightning{,2}, rainbow{,2} | группы ×2 | |
| slide, slide4 | группа ×2 | slide2/slide3 — сироты (почти беззвучные) |
| bonk, explosion, big_bomb, bonus, magic, pet, toggle | по 1 файлу | |
| weather_{sunny,rain,snow,autumn,night} | `playLoop` ×5 в snake | fog — null (файла нет) |

### Список SFX-мапов подключённых экранов
| Экран | SFX |
|---|---|
| snake | chomp (съедание), hiss (старт раунда), pet (гладьба), step (каждый 3-й шаг), bonk, star, win + 5 погодных лупов (fog — тишина) |
| match3 | explosion (бомба), big_bomb (мега-бомба) |
| mosaic | slide (попадание кусочка, вместо correct) |
| bubbles | magic (волшебный квадрат), lightning (молния), rainbow (радуга-погода) |
| build-word | whoosh (полёт слога), bonus (+600 мс после win золотого слова) |
| build-sentence | whoosh (полёт слова) |
| parents / parent-zone | toggle (на переключениях) |
