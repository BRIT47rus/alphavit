# build-sentence — волна mp3-подключения (2026-11-05)

Продолжение аудита `docs/build-sentence-audit-2026-11-03.md`. Код изменён; diff — в `git diff` (файлы перечислены в §5).

## 0. Инвентаризация

### `assets/audio/sentences/` — 25/25 файлов

| Файл | ffprobe, с | Длительность в карте (ceil 50 мс) |
|---|---|---|
| babushka_vyazhet_sharf.mp3 | 1.80 | 1800 |
| brat_risuet_kota.mp3 | 1.60 | 1600 |
| deti_igrayut_vmeste.mp3 | 1.85 | 1850 |
| devochka_poet.mp3 | 1.30 | 1300 |
| devochka_risuet_dom.mp3 | 1.85 | 1850 |
| dojd_idet.mp3 | 1.30 | 1300 |
| koshka_lovit_myshku.mp3 | 1.80 | 1800 |
| kot_pet_moloko.mp3 | 1.55 | 1550 |
| kot_spit.mp3 | 1.30 | 1300 |
| malchik_igraet.mp3 | 1.30 | 1300 |
| malchik_lovit_rybu.mp3 | 1.60 | 1600 |
| mama_doma.mp3 | 1.05 | 1050 |
| mama_moet_ramu.mp3 | 1.55 | 1550 |
| mama_varit_sup.mp3 | 1.45 | 1450 |
| myshka_bezhit.mp3 | 1.05 | 1050 |
| myshka_est_syr.mp3 | 1.55 | 1550 |
| olya_est_yabloko.mp3 | 1.70 | 1700 |
| papa_chinit_stul.mp3 | 1.40 | 1400 |
| papa_chitaet_knigu.mp3 | 1.60 | 1600 |
| papa_est.mp3 | 1.20 | 1200 |
| ptica_est_hleb.mp3 | 1.80 | 1800 |
| ptica_letit.mp3 | 1.40 | 1400 |
| sobaka_est_kost.mp3 | 1.85 | 1850 |
| sobaka_laet.mp3 | 1.20 | 1200 |
| solnce_svetit.mp3 | 1.45 | 1450 |

Формат: mp3 44.1 кГц моно 192 кбит/с — совпадает с остальным голосовым блоком.

### `assets/audio/actions/` — 7/7 новых файлов (всего в папке 94)

| Файл | ffprobe, с | Длительность в карте |
|---|---|---|
| molodecpredlozheniesobrano.mp3 | 2.40 | 2400 |
| molodecteppotrislova.mp3 | 2.60 | 2600 |
| poprobuietoslovo.mp3 | 1.60 | 1600 |
| soberipredlozhenie.mp3 | 1.45 | 1450 |
| zdesbudetpervoeslovo.mp3 | 1.95 | 1950 |
| zdesbudettretieslovo.mp3 | 1.85 | 1850 |
| zdesbudetvtoroeslovo.mp3 | 2.00 | 2000 |

**Отсутствующих нет: 25/25 + 7/7 = 32/32.** Дозаписывать в этой волне нечего.

Нюанс: файл «ДОЖДЬ ИДЁТ» назван `dojd_idet.mp3` (транслит без `z`), а `sentence.id` = `'dozhd-idet'`. Карта это покрывает (ключ ≠ имя файла — `require()` держит путь); если когда-нибудь появится код, строящий путь из `id` прямо, — помнить про это место.

## 1. Что подключено (все 32 mp3)

| Событие (аудит #) | Было | Стало |
|---|---|---|
| 1 старт раунда | TTS «Собери предложение» | `actions/soberipredlozhenie.mp3` под `hasUserGesture()` |
| 2 слово в слот | mp3 + TTS-фолбэк | `bukvi/words/<word>.mp3`; нет → `reportMissingVoice`, без TTS |
| 3 похвала победы | TTS (2 варианта) | `actions/molodecpredlozheniesobrano.mp3`; на 5-й победе — `molodecteppotrislova.mp3` |
| 4 победные слова по одному | mp3 + TTS-фолбэк | `bukvi/words/<word>.mp3`, шаг по `WORD_DURATIONS_MS` |
| 5 победа: фраза целиком | TTS | `sentences/<slug>.mp3` (ключ `sentence.id`) |
| 6 тап по карточке | TTS | `sentences/<slug>.mp3` |
| 7 💡 подсказка | TTS rate 0.6 | `bukvi/words/<word>.mp3` обычным темпом (медленных записей нет — §4) |
| 8 long press | TTS rate 0.5 | `bukvi/words/<word>.mp3` обычным темпом |
| 9 авто-подсказка | TTS «Попробуй это слово» | `actions/poprobuietoslovo.mp3` |
| 10 пустой слот | TTS по ordinals | `actions/zdesbudet{pervoe,vtoroe,tretie}slovo.mp3` — ровно 3, «четвёртое» убрано |

Три канала (action/word/sentence) играют с гейтом «Включить озвучку», громкость 1, rate 1, без вибрации. `Speech.speak` в файле — **0**; `Speech.stop()` остаётся защитным (гасит хвост чужого TTS).

## 2. Фиксы таймингов победы (F1/F2 аудита)

- **F2:** «Молодец!» стартует после конца последнего слова: `winDelay = max(300, WORD_DURATIONS_MS[lastWord] + 100)`. Раньше фиксированные 600 мс наезжали на слова 0.6+ с.
- **F1:** победные слова идут с накоплением «длительность + 200 мс»; фраза целиком — после последнего слова (+100 мс). Раньше `WORD_STEP = 650` обрезал «бабушку» (1.20 с) и «стул» (1.15 с) следующим словом того же канала. Константы `WIN_SPEECH_DELAY` / `WORD_SPEECH_START` / `WORD_STEP` / `WHOLE_SENTENCE_GAP` удалены.
- Ключ похвалы выбирается по тому же правилу, что прежний `winPhrase`: 5-я победа сессии (переход на 3 слова, один раз) — `molodecteppotrislova`, иначе `molodecpredlozheniesobrano`.
- Экономика цепочки на примере «БАБУШКА ВЯЖЕТ ШАРФ»: похвала (2.4 с) → 1.20 + 0.2 → 1.05 + 0.2 → 0.65 + 0.2 → фраза 1.80 — всё с запасом, ничего не режется.

## 3. Улучшения UX из аудита (часть 5)

| Пункт | Статус | Что сделано |
|---|---|---|
| F1 (P2-1: маскот-sad 800 мс) | ✅ сделано | таймер на 800 мс убран; сброс — в `placeWord` (верное слово) и `dealSentence`; грусть держится до верного действия — 800 мс ребёнок не считывал |
| F2 (P2-6: пустой слот) | ✅ сделано | 3 записи `zdesbudet*`; «четвёртое» из ordinals удалено (4-сложных предложений нет) |
| F3 (P2-8: a11y слотов) | ✅ сделано | «Слово МАМА, второе в предложении. Нажми, чтобы вернуть» / «второе место в предложении, пустое» (`slotOrdinal()` = первое/второе/третье) — вместо «Слот 2» |
| F4 (P3-11) | ✅ сделано | `IDLE_HINT_MS` 8000 → **6000**: 2–3 года ждут помощь поменьше |
| F5 (P3-12: бейдж перехода на 3 слова) | ⏸ отложено | косметика перехода, голос не блокирует — следующая волна |
| F6 (P3-10: замер аниматоров) | ⏸ отложено | нужен живой замер кадров, правок кода не требует |
| F7 (P3-9: «Далее➡» на 320 px) | ⏸ отложено | требует проверки в реальной сборке (568×320) |

## 4. ЧТО ЕЩЁ НУЖНО ЗАПИСАТЬ (не блокирует)

1. **49 медленных версий слов (P2)** — `assets/audio/bukvi/words_slow/<slug>.mp3`, slug = файлу из `bukvi/words/`. Полный список slugов — Часть 1 аудита 2026-11-03. Нюансы имён: «мышку» = `myshku.mp3` (форма слова), «мышка» = `mishka.mp3`, «мишка» = `mishka2.mp3`. Пока записей нет: 💡 и long press играют словом обычным темпом (осознанный компромисс: растянуть mp3 кодом нельзя — упадёт питч).
2. **4 транс-случая на прослушивание** (есть риск, что запись смыслово про другое):
   - `bukvi/words/pet.mp3` — «ПЬЁТ» или «петь»?
   - `bukvi/words/poet.mp3` — «ПОЁТ» или «поэт»?
   - `bukvi/words/est.mp3` — «ЕСТ» или «есть»?
   - `bukvi/words/moet.mp3` — «МОЕТ» (про «маму моет раму») или «моёт»?
   Неверный смысл → перезапись + обновление `WORD_DURATIONS_MS`.
3. **Из 32 файлов этой волны не хватает: ничего** — 25/25 и 7/7 найдены.
4. Сироты карты ACTION (не из этой волны), нигде не играются: `molodeceto`, `coberislovo`, `slot` — прослушать и решить судьбу.

## 5. Правки в файлах

| Файл | Что |
|---|---|
| `src/utils/sentenceAudio.ts` | НОВЫЙ: `SENTENCE_AUDIO` (25, ключ = `sentence.id` с дефисами), `SENTENCE_DURATIONS_MS` (ffprobe, ceil до 50), `hasSentenceAudio`/`getSentenceAudio`/`getSentenceDuration` |
| `src/utils/audioEngine.ts` | седьмой канал `sentenceChannel` (`makeChannel`, `playSentenceAsset`, `stopSentenceSources`), вошёл в `stopAllSounds`; комментарий семи каналов обновлён |
| `src/utils/sounds.ts` | +`playSentenceSound(id)`/`stopSentenceSound()` (гейт «Включить озвучку», вибрации нет) |
| `src/utils/actionAudio.ts` | +7 ключей в `ACTION_AUDIO` и `ACTION_DURATIONS_MS` (94/94, оба списка синхронно) |
| `src/app/build-sentence.tsx` | D (10 событий на mp3, `reportMissingVoice`, остановки каналов, ordinals→3), E (тайминги по длительностям, старые константы удалены), F (F1/F3/F4) |
| `Readme.md` | раздел «Что сделано» 2026-11-05 |
| `AGENTS.md` | правило 21 звук-архитектуры: семь каналов, `actions/` 94, `sentences/` 25, build-sentence в «Где подключено» |

Не тронуто: `data/buildSentences.ts`, `letterAudio.ts`, `rhymeAudio.ts`, `syllableAudio.ts`, `verseAudio.ts`, `voiceSequence.ts`, разметка маскота/карточки/слотов (кроме текстов a11y и удалённого таймера F1), `reduceMotion`-ветки, SFX-канал `playSfx`.

## 6. Греп-проверки (по `src/app/build-sentence.tsx`)

| Что | Требование | Факт |
|---|---|---|
| `Speech.speak` | **0** | **0** |
| `reportMissingVoice` | ≥ 6 | **12** строк-вхождений: определение + 11 вызовов (все ветви `!played`) + упоминание в шапке |
| `playActionSound` | ≥ 4 | **5** (импорт + авто-подсказка + старт раунда + похвала + пустой слот) |
| `playSentenceSound` | ≥ 2 | **3** (импорт + победа + карточка) |
| `stopActionSound` | ≥ 4 | **9** (dealSentence / cleanup / skip / next + перед каждой новой записью) |
| `stopSentenceSound` | ≥ 4 | **8** |
| `stopSyllableSound` | — | **5** (defensive, как в build-word) |
| `WIN_SPEECH_DELAY` / `WORD_SPEECH_START` / `WORD_STEP` / `WHOLE_SENTENCE_GAP` | удалены | **0** вхождений |
| Инварианты карт | — | `ids(buildSentences) == keys(SENTENCE_AUDIO)` 25/25 в 1:1; `keys(SENTENCE_DURATIONS_MS) == keys(SENTENCE_AUDIO)`; все 25+7 файлов есть в картах и на диске |

## 7. Команды

| Команда | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit` | exit **0** |
| `npm.cmd run lint` | exit **0**, 0 ошибок / 39 предупреждений проекта; в изменённых файлах (`build-sentence.tsx` + 5 utils) — **0 предупреждений** (прямой `eslint <files>` — 0 problems) |
| `npm.cmd run check` | exit **0** (окружение ✓; «фразы (actions): 94 mp3» уже в отчёте check-env) |
| `npx.cmd jest` | **75/75 тестов, 11 suites** — зелёные, exit 0 |
| `npx.cmd expo export --platform web` | exit **0**, все маршруты сохранены (`/build-sentence` 22 КБ) |
| `node scripts/check-env.js` | exit **0** (2 известных предупреждения: сироты slogi koshka/te, cmd AutoRun 1251) |
| `git status --short` | M: build-sentence.tsx, actionAudio.ts, audioEngine.ts, sounds.ts, Readme.md, AGENTS.md; ??: sentenceAudio.ts, assets/audio/sentences/, 7 новых actions/*.mp3, docs/build-sentence-audit-2026-11-03.md, docs/build-sentence-audit-2026-11-05.md (ассеты mp3 владельца — незакоммиченные файлы владельца, не тронуты) |

## 8. Что осталось за человеком

1. **Слуховая приёмка** живого прогона (события — §1); особое внимание:
   - победа 2-словного → `molodecpredlozheniesobrano` играет ПОСЛЕ конца последнего слова (+100 мс), а не сразу;
   - самая длинная цепочка «бабушка → вяжет → шарф → БАБУШКА ВЯЖЕТ ШАРФ» — три слова не обрывают друг друга (1.20 + 1.05 + 0.65 + 1.80 с);
   - 5-я победа подряд → `molodecteppotrislova`; 6-я — снова обычная похвала;
   - пустой слот 1/2/3 → три разные записи;
   - 💡/long press → слово обычным темпом (медленных записей пока нет — §4.1);
   - уход с экрана во время цепочки → тишина после возврата (общий `stopAllSounds`); реклама и сворачивание вкладки тоже глушат.
2. **49 медленных версий слов** (P2, §4.1) → после записи: карта `words_slow` + поддержка «медленно» для 💡/long press.
3. **4 транс-случая** (§4.2): прослушать `pet/poet/est/moet`.
4. Сироты ACTION-карты `molodeceto` / `coberislovo` / `slot` — судьба за владельцем.
5. F5/F6/F7 — отложенные P3 (причины в §3).
