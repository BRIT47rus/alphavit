# TTS-задолженность — проход 1: инвентарь (2026-11-12)

**Тип:** статическая инвентаризация. Код и ассеты не менялись — только чтение.
**Дата:** 2026-11-12 (срез кода: коммит `b1a908b`).
**Источник:** `docs/tts-audit-2026-11-09.md` (полный аудит); этот документ — свежая сверка той таблицы с текущим кодом.

---

## 1. Метод

- `grep Speech.speak / Speech.stop / reportMissingVoice` по `src/app/{game,match3,missing-letter,mosaic,parent-zone,study}.tsx`;
- чтение каждого вызова с контекстом ±10–15 строк — классификация: `if (!played)`-фолбэк (мёртвый) или прямой вызов (живой);
- сверка ключей с картами `ACTION_AUDIO`/`WORD_AUDIO`/`LETTER_AUDIO`/`RHYME_AUDIO` (`utils/actionAudio.ts`, `utils/letterAudio.ts`, `utils/rhymeAudio.ts`) и с аудитом §5 (все ключи по спискам §3.2 подтверждены аудитом, код самих карт по этому списку дополнительно не перечитывался — сверка сделана в аудите 2026-11-09 скриптом);
- слоги `ПА/РА/РО/ВОЗ` сверены с `SYLLABLE_AUDIO` прямой проверкой ключей карты (скрипт на Node, 198 ключей).

---

## 2. Итог по экранам

| Экран | Фолбэков в аудите (2026-11-09) | Фактически сейчас | Изменение |
|---|---|---|---|
| `app/game.tsx` | 7 | **7** | без изменений |
| `app/match3.tsx` | 6 | **6** | без изменений (строки сдвинулись) |
| `app/missing-letter.tsx` | 7 | **7** | без изменений |
| `app/mosaic.tsx` | 5 | **5** | без изменений |
| `app/parent-zone.tsx` | 3 | **3** | без изменений |
| `app/study.tsx` | 7 | **6** | «Нажми на картинку!» (аудит :491) уже убран |
| **Итого** | 35 | **34** | |

---

## 3. Таблица вызовов «файл:строка → контекст → что дублирует → ключ»

Все 34 вызова — **мёртвые фолбэки** `if (!played) Speech.speak(...)` (mp3-вызов рядом есть, ключ/слово в карте есть → при рабочем аудио-движке ветка не срабатывает). Формат: строка срез `b1a908b`.

### 3.1 `app/game.tsx` (7)

| Строка | Контекст | Что дублирует | kind | Ключ |
|---|---|---|---|---|
| 297 | `playWordStep`: `playWordSound(word).then` → `if (!played)` | слово раунда («кот») | `word` | `word` (нижний регистр делает `normalizeWordKey`) |
| 411 | серия 5: `playActionSound('otlichnotypoluchaeshzvezdu')` → `if (!played)` | «Отлично! Ты получаешь звезду!» | `action` | `otlichnotypoluchaeshzvezdu` |
| 428 | серия 10: `playActionSound('votetodaesheodnazvezda')` → `if (!played)` | «Вот это да! Ещё одна звезда!» | `action` | `votetodaesheodnazvezda` |
| 445 | верный ответ: `playActionSound('molodec')` → `if (!played)` | «Молодец!» | `action` | `molodec` |
| 480 | слово раунда: `playLetterSound(letter)` → `if (!played)` | имя буквы (звук, напр. «ка») | `letter` | `letter` |
| 509 | ошибка: `playActionSound('poprobuiwshe')` → `if (!played)` | «Попробуй ещё» | `action` | `poprobuiwshe` |
| 527 | подсказка после 3 ошибок: `playActionSound('poprobuiwshevotetabukva')` → `if (!played)` | «Попробуй ещё, вот эта буква» | `action` | `poprobuiwshevotetabukva` |

Прочие `Speech`-употребления в game: `Speech.stop()` (266, 405, 422, 439, 503, 523) — lifecycle, остаются.

### 3.2 `app/match3.tsx` (6)

| Строка | Контекст | Что дублирует | kind | Ключ |
|---|---|---|---|---|
| 715 | вход: `playActionSound('peretashikartinkiisoberitrivryad')` → `if (!played)` | «Перетащи картинки и собери три в ряд!» | `action` | `peretashikartinkiisoberitrivryad` |
| 1045 | без ходов → мега-бомба: `playActionSound('najminabolshuyubombu')` → `if (!played)` | «Нажми на большую бомбу!» | `action` | `najminabolshuyubombu` |
| 1080 | матч: `playActionSound('molodec')` → `if (!played)` | «Молодец!» | `action` | `molodec` |
| 1106 | весь набор собран: `playActionSound('umnizavsebukvisobranu')` → `if (!played)` | «Умница! Все буквы собраны!» | `action` | `umnizavsebukvisobranu` |
| 1204 | бомба: `playActionSound('molodec')` → `if (!played)` | «Молодец!» (дубль) | `action` | `molodec` |
| 1337 | мега-бомба взорвана: `playActionSound('bumvseplitkivzorvalis')` → `if (!played)` | «Бум! Все плитки взорвались!» | `action` | `bumvseplitkivzorvalis` |

В match3 есть **локальный** `reportMissingVoice` (строка 607, kind: `letter|word|syllable|action`) — уже используется в режиме букв (тап по собранной плитке, строка 1744). Для 6 фолбэков достаточно вызвать его же.

### 3.3 `app/missing-letter.tsx` (7)

| Строка | Контекст | Что дублирует | kind | Ключ |
|---|---|---|---|---|
| 665 | серия 3: `playActionSound('tripodryad')` → `if (!played)` | «Три подряд!» | `action` | `tripodryad` |
| 674 | серия 5: `playActionSound('pyatpodryad')` → `if (!played)` | «Пять подряд!» | `action` | `pyatpodryad` |
| 685 | серия 10: `playActionSound('desyattigenii')` → `if (!played)` | «Десять! Ты гений!» | `action` | `desyattigenii` |
| 724 | верный ответ: `playActionSound('molodec')` → `if (!played)` | «Молодец!» | `action` | `molodec` |
| 749 | слово-награда: `playWordSound(spokenWord)` → `if (!played)`; **внутри ветки есть `return` и `wordFilePlayedRef` ставится только на success** | слово пазла («кот») | `word` | `spokenWord` = `puzzle.word.toLowerCase()` |
| 779 | 10 решено: `playActionSound('uratiugadaldesyatslov')` → `if (!played)` | «Ура! Ты угадал десять слов!» | `action` | `uratiugadaldesyatslov` |
| 801 | ошибка: `playActionSound('netak')` → `if (!played)` | «Не так» | `action` | `netak` |

⚠ Особенность :749: ветка не «дубль», а влияет на `wordFilePlayedRef.current = true` (строка 756) — при замене на `reportMissingVoice` надо сохранить `return`-структуру (ref ставится только когда mp3 реально сыграл). См. §8.

### 3.4 `app/mosaic.tsx` (5)

| Строка | Контекст | Что дублирует | kind | Ключ |
|---|---|---|---|---|
| 530 | подсказка 💡: `playActionSound('etotkusocheksuda')` → `if (!played)` | «Этот кусочек сюда» | `action` | `etotkusocheksuda` |
| 618 | задание раунда (под гейтом `hasUserGesture()`): `playActionSound('soberikartinku')` → `if (!played)` | «Собери картинку» | `action` | `soberikartinku` |
| 692 | победа: `playActionSound('molodec')` → `if (!played)` | «Молодец!» | `action` | `molodec` |
| 702 | победа, слово: `playWordSound(winWord.text)` → `if (!played)` | слово победы («кот») | `word` | `winWord.text.toLowerCase()` |
| 882 | тап по карточке победы: `playWordSound(wordRef.current.text)` → `if (!played)` | слово победы (повтор) | `word` | `wordRef.current.text.toLowerCase()` |

### 3.5 `app/parent-zone.tsx` (3)

| Строка | Контекст | Что дублирует | kind | Ключ |
|---|---|---|---|---|
| 139 | вход (useFocusEffect): `playActionSound('razdeldlyaroditeleynajminazvezdu3raza')` → `if (!played)` | «Раздел для родителей. Нажми на звёздочку три раза» | `action` | `razdeldlyaroditeleynajminazvezdu3raza` |
| 166 | замок открыт: `playActionSound('dobropojalovat')` → `if (!played)` | «Добро пожаловать!» | `action` | `dobropojalovat` |
| 211 | сброс змейки: `playActionSound('progreszmeikisbroshen')` → `if (!played)` | «Прогресс змейки сброшен» | `action` | `progreszmeikisbroshen` |

### 3.6 `app/study.tsx` (6)

| Строка | Контекст | Что дублирует | kind | Ключ |
|---|---|---|---|---|
| 620 | `speakWordAloud`: `playWordSound(data.word)` → `if (played) return;` → TTS | слово варианта («кот») | `word` | `data.word` |
| 627 | ветка `!hasLetterAudio(letter)` — **недостижима (33/33)**, страховка «если файл уберут»: «звук, слово» одной TTS-фразой | «ка, Кот!» | `letter` | `letter` (слова: `data.word`) |
| 644 | `playLetterSound(letter)` не сыграл → «звук, слово» одной TTS-фразой | «ка, Кот!» | `letter` | `letter` |
| 667 | `speakVariantWord`: `playWordSound(data.word)` → `if (played) return;` → TTS | слово при смене варианта | `word` | `data.word` |
| 729 | все буквы выучены: `playActionSound('uratyviuchilvsebukvu')` → `if (!played)` | «Ура! Ты выучил все буквы!» | `action` | `uratyviuchilvsebukvu` |
| 995 | стих в модалке: `playRhymeSound(letter)` → `if (played) return;` → `Speech.speak(rhyme, { onDone/onStopped/onError: finishRhyme })` | стих буквы (33/33 в `RHYME_AUDIO`) | `verse`/`rhyme` | `letter` |

⚠ Особенность :995: TTS-ветка несёт **логику подсветки строк стиха** (`onDone`/`onStopped`/`onError` → `finishRhyme`). Конец подсветки для файла уже планируется таймерами (строка 980: `endTimer` по `recordMs`). При замене на `reportMissingVoice` надо вызвать `finishRhyme()` в ветке «не сыграло» — иначе модалка останется в состоянии `isRhymePlaying` до `endTimer` (который уже запланирован и погасит; сверить, что двойной вызов `finishRhyme` безвреден — идемпотентен). См. §8.

---

## 4. `reportMissingVoice` в этих файлах

`reportMissingVoice` — **не** `utils/errors.ts`: в коде проекта это локальный DEV-варн в каждом экране (паттерн однородный).

| Файл | Есть? | Где | Сигнатура |
|---|---|---|---|
| `match3.tsx` | ✅ | :607 | `useCallback((kind: 'letter'|'word'|'syllable'|'action', key) => { if (__DEV__) console.warn('[match3] нет mp3: …') })` |
| `game.tsx` | ❌ | — | завести локально (шаблон — build-word.tsx:334) |
| `missing-letter.tsx` | ❌ | — | — |
| `mosaic.tsx` | ❌ | — | — |
| `parent-zone.tsx` | ❌ | — | — |
| `study.tsx` | ❌ | — | — |

Эталонные реализации: `build-word.tsx:334` (kind: `letter|word|syllable|action|verse`), `memory.tsx:168`, `index.tsx:246` (только `action`), `build-sentence.tsx:95` (module-scope function), `zaitsev-cubes.tsx:225`. Все выводят `[<экран>] нет mp3: kind/key` в DEV.

---

## 5. Живые TTS — сверка с аудитом (не трогать)

| Место из аудита | Фактически (b1a908b) | Статус |
|---|---|---|
| `KidAlertHost.tsx:30` | `KidAlertHost.tsx:48` — `Speech.speak(phrase, { language: 'ru-RU', pitch: 1.0, rate: 0.85 })` | **живой**, оставить |
| `PremiumLockModal.tsx:54` | `Speech.speak` в файле **нет** — переведён на mp3 (волна 2026-11-10) | подтверждено, TTS не вернулся |
| `match3.tsx:1865` / `:1873` | в этих местах `Speech.speak` больше нет: реплей плитки — `playVoiceSequence` (bukva + буква, :1726) + слоги с `reportMissingVoice('syllable', …)` (:1744) | подтверждено, волна B сделана |
| `voiceSequence.ts:117/138/139/142` | на месте (TTS-фолбэк шагов склеек, страховка) | не трогать |
| `utils/speech.ts:65` | обёртка (тумблер, ducking) | не трогать |
| `yandex.ts` (`Speech.stop()`) | на месте | не трогать |

Прочие прямые `Speech.speak` по `src/` отсутствуют (43 совпадения = обёртка + voiceSequence + KidAlertHost + 34 фолбэка + комментарии).

---

## 6. ПАРАВОЗ — факты

**Опечатка не в `memory.tsx`, а в данных:**

| Место | Строка | Код |
|---|---|---|
| `src/data/memoryPools.ts` | **70** | `{ value: '🚂', word: 'ПАРАВОЗ', syllables: ['ПА', 'РА', 'ВОЗ'] }` (EMOJI_POOL) |
| `src/data/mediaWarm.ts` | **115** | `'ПАРАВОЗ'` в списке `MEMORY_WORDS` (прогрев) |

`memory.tsx` сам ключ не пишет: он потребляет `item.word`/`item.syllables` из пула:
- слово: `playWordSound(item.word!)` (memory.tsx:276; запись найдётся по `normalizeWordKey` → нижний регистр) → сейчас тишина + `reportMissingVoice('word', 'ПАРАВОЗ')`;
- слоги баннера: `playSyllableSound(syl)` по `item.syllables` (memory.tsx:262);
- баннер показывает слово текстом — визуально тоже «ПАРАВОЗ» (исправится вместе с данными).

**Карты и записи:**

| Что | Где | Статус |
|---|---|---|
| `WORD_AUDIO['паровоз']` | `utils/letterAudio.ts:284` (`words/paravoz.mp3`), длительность :583 (0.96 с) | ✅ есть — поменять ключ данных, TTS-запись не нужна |
| слог `па` | `SYLLABLE_AUDIO` (pa.mp3) | ✅ |
| слог `ра` | `SYLLABLE_AUDIO` (ra.mp3) | ✅ (сейчас читается «ПА-РА-ВОЗ» — неверно) |
| слог **`ро`** | `SYLLABLE_AUDIO` (ro.mp3) | ✅ — правильное деление **ПА-РО-ВОЗ** полностью закрыто записями |
| `mediaWarm.ts:115` | `'ПАРАВОЗ'` | поправить вместе с пулом, иначе прогрев греет несуществующий ключ |

Исправление данных: `word: 'ПАРОВОЗ'`, `syllables: ['ПА', 'РО', 'ВОЗ']` — оба места (memoryPools.ts:70, mediaWarm.ts:115).

---

## 7. Что НЕ входит в проход 2 (запасы/инфраструктура)

- `voiceSequence.ts` TTS-фолбэки шагов — страховка, оставлены;
- `KidAlertHost` — живой TTS диалогов без `voiceKeys`;
- `bubbles.tsx` `kind: 'tts'` (:593) — недостижим (аудит §11), вне шести экранов;
- `Speech.stop()`-вызовы во всех шести экранах — lifecycle, остаются;
- `SYLLABLE_AUDIO` дыры 20 слогов match3 — это отсутствие записей (не TTS-задолженность; вне этой задачи).

---

## 8. Нюансы для прохода 2 (куда смотреть при замене)

1. **`missing-letter.tsx:749`** — в ветке `!played` есть `return`; `wordFilePlayedRef.current = true` ставится только при success (строка 756). Замена: `if (!played) { reportMissingVoice('word', spokenWord); return; }` — структуру сохранить.
2. **`study.tsx:995`** — TTS-ветка ведёт `finishRhyme` через `onDone/onStopped/onError`. При удалении: `if (!played) { reportMissingVoice('verse'/'rhyme', letter); finishRhyme(); return; }` (идемпотентность `finishRhyme` сверить: он вызывается и из `closeRhyme`, и из `endTimer`).
3. **`study.tsx:627`** — ветка недостижима (33/33), но это единственный путь, если файл буквы когда-нибудь уберут: политика «тишина + reportMissingVoice» распространяется и на неё (решение владельца из ТЗ).
4. **Удаление импорта `Speech`** — в каждом из 6 файлов останутся `Speech.stop()` (cleanup/перед цепочками), поэтому импорт `Speech` сохраняется во всех 6. Сверить пофайльно после правки.
5. **kind для study-стиха** — в build-word тот же смысл назван `'verse'`; в `playRhymeSound` карта — `RHYME_AUDIO`. Выбрать один термин и записать в отчёт прохода 2.
6. **Новые локальные `reportMissingVoice`** — по шаблону однородных реализаций (§4), сообщение `[<экран>] нет mp3: kind/key`.

---

## 9. Не проверено

- Живой прогон не выполнялся — выводы статические (срез кода `b1a908b`).
- Сверка ключей с картами повторно скриптом не запускалась — полагаемся на §5 аудита 2026-11-09 (все 34 ключа там подтверждены) плюс прямая проверка слогов `па/ра/ро/воз` в `SYLLABLE_AUDIO`.
