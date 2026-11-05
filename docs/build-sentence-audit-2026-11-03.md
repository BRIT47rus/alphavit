# Аудит озвучки «Собери предложение» (build-sentence)

**Файл:** `docs/build-sentence-audit-2026-11-03.md` (имя — по заданию; факты сверены с диском **2026-11-05**)
**Предмет:** `src/app/build-sentence.tsx` + `src/data/buildSentences.ts`
**Режим:** только чтение, код не менялся. Отчёт — единственный новый файл.

## Метод

| Что | Как проверено |
|---|---|
| События с голосом | чтение `build-sentence.tsx` целиком (1841 стр.), grep `Speech.speak` / `playWordSound` / `playActionSound` |
| Слова и фразы | скрипт-разбор `src/data/buildSentences.ts` (25 предложений, `words[].sound`) |
| Карты озвучки | `letterAudio.ts` (WORD_AUDIO 207, WORD_DURATIONS_MS 207), `actionAudio.ts` (87), `syllableAudio.ts` (179), `rhymeAudio.ts` (33), `verseAudio.ts` (89) |
| Файлы на диске | `ls assets/audio/{bukvi/words,actions,slogi,styhi,styhi_words}`: words 207 mp3, actions 87 mp3, slogi 181 mp3, styhi 33 mp3, styhi_words 89 mp3 |
| Существование пути | для каждого слова проверено `fs.existsSync` по фактическому `require(...)` из WORD_AUDIO |

## Сводка (Часть 0)

| Метрика | Значение |
|---|---|
| **N** — событий с голосом | **10** |
| **X** — событий целиком на mp3 (без TTS-ветки) | **0** |
| **Y** — TTS-фолбэк (mp3 есть, TTS только в ветке «не удалось») | **2** (события 2 и 4) |
| **Z** — TTS без mp3 (робот, файла нет) | **8** (события 1, 3, 5, 6, 7, 8, 9, 10) |
| **W** — осознанная тишина | **0** |

> Важно: в событиях 2 и 4 mp3 реально играет **всегда** — покрытие слов 49/49, ни одного слова без файла. То есть «живая» доля робота в игре = 8 событий из 10, и это ровно те события, где звучит **фраза/предложение**, а не слово.
> Mascot, конфетти, «🔥 ×N», «🏆 +2 ⭐» — озвучки не имеют (только SFX `star`/`win`/`whoosh`/`click`), в N не входят.

## Часть 0 — все события озвучки

| # | Событие | Функция в файле (строка) | Сейчас | Источник | Файл | Рекомендация |
|---|---|---|---|---|---|---|
| 1 | Старт раунда (смена предложения) | `useEffect` L889–902, `Speech.speak` **L896** | TTS «Собери предложение», rate 0.9 | **TTS без mp3** | — | записать `actions/soberipredlozhenie.mp3`, звать `playActionSound`, TTS оставить фолбэком |
| 2 | Постановка слова в слот | `placeWord` L905, `playWordSound` **L915**, `Speech.speak` **L917** | mp3 слова, иначе TTS rate 0.8 | **TTS-фолбэк** | `assets/audio/bukvi/words/<slug>.mp3` — **49/49 есть** (см. Часть 1) | ничего не писать; ветку TTS сохранить |
| 3 | Победа: похвала | `placeWord` L983–995, `Speech.speak(winPhrase)` **L990** | TTS «Молодец! Предложение собрано!» (L983) / «Молодец! Теперь по три слова!» (L986), pitch 1.3 | **TTS без mp3** | — | 2 файла в `actions/` (см. Часть 3). `molodectusobralslovo` («…собрал слово») **не подходит** |
| 4 | Победа: слова по одному | `placeWord` L997–1023, `playWordSound` **L1003**, `Speech.speak` **L1005** | mp3 каждого слова, иначе TTS rate 0.8 | **TTS-фолбэк** | те же 49 файлов `words/` | ветку TTS сохранить; шаг цепочки — по `WORD_DURATIONS_MS` (см. находку F1) |
| 5 | Победа: предложение целиком | `placeWord` L1015–1022, `Speech.speak` **L1017** | TTS `sentence.text.toLowerCase()`, rate 0.85 | **TTS без mp3** | — | записать 25 фраз в `bukvi/sentences/` (Часть 2) |
| 6 | Тап по карточке — услышать ещё раз | `handleCardPress` L1221–1233, `Speech.speak` **L1227** | TTS `sentence.text.toLowerCase()` | **TTS без mp3** | — | тот же файл, что в №5 |
| 7 | 💡 подсказка (нужное слово медленно) | `handleHintButton` L1236–1254, `Speech.speak` **L1244** | TTS слова, rate **0.6** | **TTS без mp3** | — | mp3 слов есть, но «медленно» файлом не сыграть (rate 1 у записей) → нужны отдельные медленные записи (P2) |
| 8 | Long press на слове (медленно) | `handleWordLongPress` L1163–1178, `Speech.speak` **L1170** | TTS слова, rate **0.5** | **TTS без mp3** | — | то же: отдельная медленная версия или `playWordSound` с rate (сейчас API не принимает rate) |
| 9 | Авто-подсказка (простой 8 с) | `triggerHint` L759–774, `Speech.speak` **L769** | TTS «Попробуй это слово», rate 0.9 | **TTS без mp3** | — | записать `actions/poprobuietoslovo.mp3`. `poprobuietotslog` («…слог») **не подходит** |
| 10 | Тап по пустому слоту | `handleSlotPress` L1181–1209, `Speech.speak` **L1192** | TTS «Здесь будет первое/второе/третье слово» (ordinals L1189) | **TTS без mp3** | — | 3 файла в `actions/` (или одна универсальная фраза — п. 6 Части 5) |

Замечания по факту файла (не входят в 10 событий, но влияют на звук):
- G1. В `build-sentence.tsx` **нет** `playActionSound` вообще — экран никогда не берёт mp3 из `actions/`. После записи фраз потребуется импорт + `stopActionSound()` в cleanup (`useFocusEffect` L874–885), в `handleSkip` (L1212), `handleNext` (L1257), перед `Speech.stop()` в `placeWord` (L911).
- G2. `hasUserGesture()` (L894) гейтит только старт раунда — это правильно (правило 16 AGENTS.md). Новые mp3-фразы ставить под тот же гейт не нужно: они играют по действию ребёнка.
- G3. `stopWordSound()` перед TTS-фразой уже стоит (L1016) — при замене TTS на mp3 предложения этот вызов остаётся.

## Часть 1 — слова (49 уникальных, 65 вхождений)

Сумма `sentence.words.length` по 25 предложениям: 10×2 + 15×3 = **65**. Уникальных: **49**.

| № | Слово | Slug (файл) | Файл | Встречается | Статус |
|---|---|---|---|---|---|
| 1 | БАБУШКА | `babushka` | `bukvi/words/babushka.mp3` | 1 | есть |
| 2 | БЕЖИТ | `bejit` | `bukvi/words/bejit.mp3` | 1 | есть |
| 3 | БРАТ | `brat` | `bukvi/words/brat.mp3` | 1 | есть |
| 4 | ВАРИТ | `varit` | `bukvi/words/varit.mp3` | 1 | есть |
| 5 | ВМЕСТЕ | `vmeste` | `bukvi/words/vmeste.mp3` | 1 | есть |
| 6 | ВЯЖЕТ | `vyajet` | `bukvi/words/vyajet.mp3` | 1 | есть |
| 7 | ДЕВОЧКА | `devochka` | `bukvi/words/devochka.mp3` | 2 | есть |
| 8 | ДЕТИ | `deti` | `bukvi/words/deti.mp3` | 1 | есть |
| 9 | ДОЖДЬ | `dojd` | `bukvi/words/dojd.mp3` | 1 | есть |
| 10 | ДОМ | `dom` | `bukvi/words/dom.mp3` | 1 | есть |
| 11 | ДОМА | `doma` | `bukvi/words/doma.mp3` | 1 | есть |
| 12 | ЕСТ | `est` | `bukvi/words/est.mp3` | **5** | есть |
| 13 | ИГРАЕТ | `igraet` | `bukvi/words/igraet.mp3` | 1 | есть |
| 14 | ИГРАЮТ | `igrayut` | `bukvi/words/igrayut.mp3` | 1 | есть |
| 15 | ИДЁТ | `idet` | `bukvi/words/idet.mp3` | 1 | есть |
| 16 | КНИГУ | `knigu` | `bukvi/words/knigu.mp3` | 1 | есть |
| 17 | КОСТЬ | `kost` | `bukvi/words/kost.mp3` | 1 | есть |
| 18 | КОТ | `kot` | `bukvi/words/kot.mp3` | 2 | есть |
| 19 | КОТА | `kota` | `bukvi/words/kota.mp3` | 1 | есть |
| 20 | КОШКА | `koshka` | `bukvi/words/koshka.mp3` | 1 | есть |
| 21 | ЛАЕТ | `laet` | `bukvi/words/laet.mp3` | 1 | есть |
| 22 | ЛЕТИТ | `letit` | `bukvi/words/letit.mp3` | 1 | есть |
| 23 | ЛОВИТ | `lovit` | `bukvi/words/lovit.mp3` | 2 | есть |
| 24 | МАЛЬЧИК | `malchik` | `bukvi/words/malchik.mp3` | 2 | есть |
| 25 | МАМА | `mama` | `bukvi/words/mama.mp3` | **3** | есть |
| 26 | МОЕТ | `moet` | `bukvi/words/moet.mp3` | 1 | есть |
| 27 | МОЛОКО | `moloko` | `bukvi/words/moloko.mp3` | 1 | есть |
| 28 | МЫШКА | `mishka` ⚠ | `bukvi/words/mishka.mp3` | 2 | есть |
| 29 | МЫШКУ | `myshku` | `bukvi/words/myshku.mp3` | 1 | есть |
| 30 | ОЛЯ | `olya` | `bukvi/words/olya.mp3` | 1 | есть |
| 31 | ПАПА | `papa` | `bukvi/words/papa.mp3` | **3** | есть |
| 32 | ПОЁТ | `poet` | `bukvi/words/poet.mp3` | 1 | есть |
| 33 | ПТИЦА | `ptica` | `bukvi/words/ptica.mp3` | 2 | есть |
| 34 | ПЬЁТ | `pet` | `bukvi/words/pet.mp3` | 1 | есть |
| 35 | РАМУ | `ramu` | `bukvi/words/ramu.mp3` | 1 | есть |
| 36 | РИСУЕТ | `risuet` | `bukvi/words/risuet.mp3` | 2 | есть |
| 37 | РЫБУ | `rybu` | `bukvi/words/rybu.mp3` | 1 | есть |
| 38 | СВЕТИТ | `svetit` | `bukvi/words/svetit.mp3` | 1 | есть |
| 39 | СОБАКА | `sobaka` | `bukvi/words/sobaka.mp3` | 2 | есть |
| 40 | СОЛНЦЕ | `solnce` | `bukvi/words/solnce.mp3` | 1 | есть |
| 41 | СПИТ | `spit` | `bukvi/words/spit.mp3` | 1 | есть |
| 42 | СТУЛ | `stul` | `bukvi/words/stul.mp3` | 1 | есть |
| 43 | СУП | `sup` | `bukvi/words/sup.mp3` | 1 | есть |
| 44 | СЫР | `syr` | `bukvi/words/syr.mp3` | 1 | есть |
| 45 | ХЛЕБ | `hleb` | `bukvi/words/hleb.mp3` | 1 | есть |
| 46 | ЧИНИТ | `chinit` | `bukvi/words/chinit.mp3` | 1 | есть |
| 47 | ЧИТАЕТ | `chitaet` | `bukvi/words/chitaet.mp3` | 1 | есть |
| 48 | ШАРФ | `sharf` | `bukvi/words/sharf.mp3` | 1 | есть |
| 49 | ЯБЛОКО | `yabloko` | `bukvi/words/yabloko.mp3` | 1 | есть |

⚠ `мышка` → файл `mishka.mp3` (историческая коллизия: «мишка» 🐻 лежит отдельным `mishka2.mp3`). Ключ карты — `мышка`, всё работает; в именах будущих фраз (предложения) надо не повторить путаницу — см. Часть 2.

**Сводка:** всего уникальных **49**, уже есть **49**, **нужно записать слов: 0**. Длительности (`WORD_DURATIONS_MS`) есть для всех 49 — инвариант карт не нарушен.

## Часть 2 — предложения целиком (25)

Ни в `actions/`, ни в `words/`, ни в `slogi/`, ни в `styhi_words/` таких фраз нет (проверено и по ключам карт, и по именам файлов — коллизий 0).

Рекомендуемый slug = `sentence.id` из `buildSentences.ts` с `-`→`_` (id уже уникален и уже используется для защиты от повторов) — не заводим второй источник имён.

| № | Предложение | Слов | Slug | Файл | Статус |
|---|---|---|---|---|---|
| 1 | КОТ СПИТ | 2 | `kot_spit` | `bukvi/sentences/kot_spit.mp3` | нет |
| 2 | МАМА ДОМА | 2 | `mama_doma` | `bukvi/sentences/mama_doma.mp3` | нет |
| 3 | ПАПА ЕСТ | 2 | `papa_est` | `bukvi/sentences/papa_est.mp3` | нет |
| 4 | СОБАКА ЛАЕТ | 2 | `sobaka_laet` | `bukvi/sentences/sobaka_laet.mp3` | нет |
| 5 | ПТИЦА ЛЕТИТ | 2 | `ptica_letit` | `bukvi/sentences/ptica_letit.mp3` | нет |
| 6 | СОЛНЦЕ СВЕТИТ | 2 | `solnce_svetit` | `bukvi/sentences/solnce_svetit.mp3` | нет |
| 7 | ДОЖДЬ ИДЁТ | 2 | `dojd_idet` | `bukvi/sentences/dojd_idet.mp3` | нет |
| 8 | ДЕВОЧКА ПОЁТ | 2 | `devochka_poet` | `bukvi/sentences/devochka_poet.mp3` | нет |
| 9 | МАЛЬЧИК ИГРАЕТ | 2 | `malchik_igraet` | `bukvi/sentences/malchik_igraet.mp3` | нет |
| 10 | МЫШКА БЕЖИТ | 2 | `myshka_bezhit` | `bukvi/sentences/myshka_bezhit.mp3` | нет |
| 11 | МАМА МОЕТ РАМУ | 3 | `mama_moet_ramu` | `bukvi/sentences/mama_moet_ramu.mp3` | нет |
| 12 | КОТ ПЬЁТ МОЛОКО | 3 | `kot_pet_moloko` | `bukvi/sentences/kot_pet_moloko.mp3` | нет |
| 13 | ПТИЦА ЕСТ ХЛЕБ | 3 | `ptica_est_hleb` | `bukvi/sentences/ptica_est_hleb.mp3` | нет |
| 14 | ПАПА ЧИТАЕТ КНИГУ | 3 | `papa_chitaet_knigu` | `bukvi/sentences/papa_chitaet_knigu.mp3` | нет |
| 15 | ДЕВОЧКА РИСУЕТ ДОМ | 3 | `devochka_risuet_dom` | `bukvi/sentences/devochka_risuet_dom.mp3` | нет |
| 16 | СОБАКА ЕСТ КОСТЬ | 3 | `sobaka_est_kost` | `bukvi/sentences/sobaka_est_kost.mp3` | нет |
| 17 | БАБУШКА ВЯЖЕТ ШАРФ | 3 | `babushka_vyazhet_sharf` | `bukvi/sentences/babushka_vyazhet_sharf.mp3` | нет |
| 18 | МАЛЬЧИК ЛОВИТ РЫБУ | 3 | `malchik_lovit_rybu` | `bukvi/sentences/malchik_lovit_rybu.mp3` | нет |
| 19 | КОШКА ЛОВИТ МЫШКУ | 3 | `koshka_lovit_myshku` | `bukvi/sentences/koshka_lovit_myshku.mp3` | нет |
| 20 | ДЕТИ ИГРАЮТ ВМЕСТЕ | 3 | `deti_igrayut_vmeste` | `bukvi/sentences/deti_igrayut_vmeste.mp3` | нет |
| 21 | ПАПА ЧИНИТ СТУЛ | 3 | `papa_chinit_stul` | `bukvi/sentences/papa_chinit_stul.mp3` | нет |
| 22 | МАМА ВАРИТ СУП | 3 | `mama_varit_sup` | `bukvi/sentences/mama_varit_sup.mp3` | нет |
| 23 | БРАТ РИСУЕТ КОТА | 3 | `brat_risuet_kota` | `bukvi/sentences/brat_risuet_kota.mp3` | нет |
| 24 | ОЛЯ ЕСТ ЯБЛОКО | 3 | `olya_est_yabloko` | `bukvi/sentences/olya_est_yabloko.mp3` | нет |
| 25 | МЫШКА ЕСТ СЫР | 3 | `myshka_est_syr` | `bukvi/sentences/myshka_est_syr.mp3` | нет |

**Сводка:** 25 предложений, **уже есть 0**, **нужно записать 25**.

Хранение — **Вариант A (рекомендуется):** `assets/audio/bukvi/sentences/<slug>.mp3`. Это не фразы-задания (`actions/`) и не слова: папка отдельная, чтобы `playActionSound` не мог случайно подхватить длинную фразу в игре, где ждут короткую похвалу.
Вариант B (`actions/sentence_<slug>`) — **не рекомендуется**: ломает семантику `actions/` (87 коротких фраз 0.64–4.56 с), и ключ `sentence_*` станет единственным префиксным ключом в карте.

После записи (только тогда, не сейчас): `src/utils/sentenceAudio.ts` по образцу `letterAudio.ts` — `SENTENCE_AUDIO: Record<string, number>` (ключ = `sentence.id`), `SENTENCE_DURATIONS_MS`, `hasSentenceAudio`/`getSentenceAudio`/`getSentenceDuration`; в `sounds.ts` — `playSentenceSound(sentence)`/`stopSentenceSound()`; в `audioEngine.ts` — седьмой канал `sentenceChannel` (по образцу `AssetChannel`, текущих шесть: letter/word/action/rhyme/syllable/verse). Гейт «Включить озвучку» — как у остальных голосовых каналов, вибрации нет, rate 1.

## Часть 3 — фразы-события (`actions/`)

| Событие | Сейчас в коде | Искомый ключ | Файл найден? | Длительность | Вердикт |
|---|---|---|---|---|---|
| Старт раунда | L896 | `soberipredlozhenie` | **нет** | — | НЕТ. Ближайшие: `soberislovo` (1.28 с) и `coberislovo` (1.28 с) — «Собери слово», не подходят |
| Победа (обычная) | L983, L990 | `molodecpredlozheniesobrano` | **нет** | — | НЕТ. `molodec` (0.96 с) — только «Молодец!» без второй части; `molodectusobralslovo` (2.24 с) — «…собрал слово» (другая единица); `etoslovoeshenesobrano` (2.16 с) — «…ещё не собрано» (отрицание) |
| Победа 5-я (переход на 3 слова) | L986, L990 | `molodecteppotrislova` | **нет** | — | НЕТ. `tripodryad` (1.2 с) / `pyatpodryad` (1.36 с) — похвала серии в missing-letter/memory, смысл другой |
| Авто-подсказка | L769 | `poprobuietoslovo` | **нет** | — | НЕТ. `poprobuietotslog` (1.6 с) — «…слог» (build-word), не подходит; `poprobuiwshe` (1.2 с) — «Попробуй ещё», не та фраза |
| Пустой слот №1/2/3 | L1192 | `zdesbudetpervoeslovo` / `zdesbudetvtoroeslovo` / `zdesbudettretieslovo` | **нет** | — | НЕТ (ожидаемо). `slot` (0.8 с) в карте есть, но **нигде не используется** и содержимое по имени не подтверждено — брать нельзя без прослушивания |

**Сводка:** фраз-событий 5, файлов требуется **7** (у пустого слота три варианта), уже есть **0**, **нужно записать 7**.

Ключи — по конвенции `actions/` (транслит без разделителей, как `otlichnotypoluchaeshzvezdu`, `etoslovoeshenesobrano`):

| № | Текст | Ключ | Файл |
|---|---|---|---|
| 1 | «Собери предложение» | `soberipredlozhenie` | `actions/soberipredlozhenie.mp3` |
| 2 | «Молодец! Предложение собрано!» | `molodecpredlozheniesobrano` | `actions/molodecpredlozheniesobrano.mp3` |
| 3 | «Молодец! Теперь по три слова!» | `molodecteppotrislova` | `actions/molodecteppotrislova.mp3` |
| 4 | «Попробуй это слово» | `poprobuietoslovo` | `actions/poprobuietoslovo.mp3` |
| 5 | «Здесь будет первое слово» | `zdesbudetpervoeslovo` | `actions/zdesbudetpervoeslovo.mp3` |
| 6 | «Здесь будет второе слово» | `zdesbudetvtoroeslovo` | `actions/zdesbudetvtoroeslovo.mp3` |
| 7 | «Здесь будет третье слово» | `zdesbudettretieslovo` | `actions/zdesbudettretieslovo.mp3` |

Альтернатива для №2–3 — читаемые ключи с подчёркиваниями (`molodec_teper_po_tri_slova`). Допустимо, но это будет первый такой ключ в карте: лучше не смешивать два стиля.

## Часть 4 — пересечения (не дублируется ли запись)

| Слово/фраза | Найдено в другой папке | Путь | Комментарий |
|---|---|---|---|
| КОТ | `slogi` | `assets/audio/slogi/kot.mp3` | полное слово (группа «односложные EASY»); запасной источник, но канал `wordChannel` в slogi не смотрит — как замена не нужен, `words/kot.mp3` есть |
| ДОМ | `slogi` | `assets/audio/slogi/dom.mp3` | то же |
| СЫР | `slogi` | `assets/audio/slogi/syr.mp3` | то же |
| ДОМ, КОШКА, МОЛОКО, МЫШКА, СОБАКА, СЫР, ЯБЛОКО | `styhi_words` | `assets/audio/styhi_words/<slug>.mp3` | **не подходит**: это стихотворение о слове (кнопка «🎵 Стих» в build-word), а не произнесение слова. Совпадение только по slug |
| остальные 46 слов | — | — | только `words/` |
| предложения целиком (25) | — | — | нигде, 0 совпадений по ключам и по именам файлов |
| «Собери предложение», «Молодец! …», «Попробуй это слово», «Здесь будет …» | — | — | нигде; `soberislovo`/`coberislovo` — про слово, `poprobuietotslog` — про слог |

**Вывод:** из 49 слов **0 требуют записи**; **0** покрыты только слогами/буквами (все 49 закрыты `words/`); **0** действительно новых. Реально новые записи — только **фразы**: 25 предложений + 7 фраз-событий.

Мелочь для порядка: в `ACTION_AUDIO` есть три ключа, которые ни один экран не вызывает — `coberislovo` (дубль `soberislovo`), `molodeceto`, `slot`. Это не мёртвые файлы в папке действий, но и не «готовые» фразы для build-sentence: содержимое `molodeceto`/`slot` по имени не восстановить, нужна приёмка на слух.

## Часть 5 — улучшения (P1/P2/P3, не реализованы)

| # | Сейчас → предлагаю | Что даёт | Трудоёмкость | Приоритет |
|---|---|---|---|---|
| 1 | «Собери предложение», «Молодец! Предложение собрано!», «Молодец! Теперь по три слова!» — робот → 3 mp3 в `actions/` + `playActionSound` с TTS-фолбэком | задание и — главное — **объявление перехода на 3 слова** перестают зависеть от голоса устройства; сейчас на части устройств TTS звучит механически/с паузами | S | **P1** |
| 2 | Предложение целиком (25 фраз) — TTS `sentence.text.toLowerCase()` → mp3 в `bukvi/sentences/` + `playSentenceSound` (события 5 и 6 одним файлом) | ядро игры: ребёнок слышит «мальчик играет» живой фразой, а не тремя словами без интонации | M | **P1** |
| 3 | Озвучка фраз синхронизирована с цепочкой победы фиксированными 650/1700 мс → после записи считать шаги по `WORD_DURATIONS_MS` (+ `SENTENCE_DURATIONS_MS`) | сейчас слова в цепочке победы режутся: `WORD_STEP = 650`, а «бабушка» 1.20 с, «стул» 1.15, «спит» 1.05 → хвост обрывается новым словом того же канала (находка F1) | S | **P1** |
| 4 | «Молодец!» стартует через `WIN_SPEECH_DELAY = 600` после постановки последнего слова → пауза = длительность последнего слова | «Молодец!» сейчас наезжает на слово длиннее 0.6 с (находка F2) | S | P2 |
| 5 | 💡/long press — TTS rate 0.6/0.5 → записать 49 медленных версий (`bukvi/words_slow/<slug>.mp3`, тот же slug) и научить `playWordSound` второму источнику | «медленно» остаётся медленным, но живым голосом; подменять обычным темпом нельзя — ребёнок ждёт растянутое произношение | L | P2 |
| 6 | Пустой слот — 4 варианта фразы в коде («первое/второе/третье/четвёртое») → 3 файла по номерам **или** одна запись «Здесь будет слово» (номер ребёнок и так видит цифрой в слоте) | 3 файла вместо 4-вариантной строки в коде; меньше ветвлений, одна интонация | S | P2 |
| 7 | Маскот: sad 800 мс (L1155), thinking 8 с (L786), hint по 💡 → те же пороги, что в build-word, стоит пересмотреть | грусть на 0.8 с ребёнок не считывает; «задумчивость» на 8 с приходит одновременно с подсказкой — визуально это «обиделся и подсказал» | M | P2 |
| 8 | a11y слотов: «Слот 2, слово МАМА. Нажми, чтобы вернуть» (L240–245) → «Слово МАМА, второе в предложении» | VoiceOver читает «Слот» — слово, которого нет в лексиконе ребёнка; при этом порядок (второе) теряется | S | P2 |
| 9 | Карточка победы: «Далее ➡» справа при `width ≥ 360`, снизу иначе (L721, L1435–1457) | проверить на 320 px в реальной сборке: там карточка + кнопка + слоты делят высоту; если кнопка уезжает под баннер — перейти на компактную строку раньше 360 | S | P3 |
| 10 | Нагрузка аниматоров: fill/pulse/flash ×N слотов + enter/press/used/shake/hintPulse ×M слов + карточка + экран (flash/star/gold/combo/sideButtons/fly) → замерить одновременные на празднике 3-словного | на 3 словах ~20 значений приемлемо; риск — «золотое» 5-е предложение (goldPulse + win + star + confetti + карточка одновременно) | M | P3 |
| 11 | `IDLE_HINT_MS = 8000` → 6000 для 2–3 лет, 8000 оставить для 4+ | раньше приходит помощь, меньше «тыканья наугад»; связано с п.7 | S | P3 |
| 12 | Бейдж «N/5» скрыт при 0 и после 5 (L1342–1349) → оставить видимым один раунд после перехода на 3 слова | ребёнок видит, что «стало больше слов», и не воспринимает это как поломку | S | P3 |

(F1/F2 — факты из кода, не гипотезы: `WORD_STEP = 650` L65, `WIN_SPEECH_DELAY = 600` L56, `WORD_DURATIONS_MS` содержит значения до 1200 мс.)

## Часть 6 — что не рекомендуется

- Не выдумывать ключи: `soberipredlozhenie`, `molodecpredlozheniesobrano`, `molodecteppotrislova`, `poprobuietoslovo`, `zdesbudet*` **не существуют** — до записи это TTS, а после перехода на «только файл» — `reportMissingVoice` (Dev-warn) и тишина.
- Не подставлять «похожие»: `molodectusobralslovo` («слово»), `poprobuietotslog` («слог»), `etoslovoeshenesobrano` (отрицание), `tripodryad` («три подряд»), `soberislovo`/`coberislovo` («Собери слово») — другая семантика.
- Не использовать `styhi_words/` как слова: это стихи, а не произнесение.
- Не переносить предложения в `actions/` и не смешивать с фразами-заданиями.
- Не играть медленные подсказки обычным темпом «за неимением» — ребёнок ждёт замедление; либо отдельные записи, либо честный TTS.
- Не менять `buildSentences.ts` (слова/фразы — зона владельца) и не добавлять зависимости.

## Проверки

| Проверка | Результат |
|---|---|
| `docs/build-sentence-audit-2026-11-03.md` | создан (этот файл) |
| Таблицы «слова / предложения / фразы-события» | 49 / 25 / 7 файлов (5 событий) |
| Все ключи — из фактических карт | да: WORD_AUDIO 207, ACTION_AUDIO 87, SYLLABLE_AUDIO 179, RHYME_AUDIO 33, VERSE_AUDIO 89 |
| Все пути файлов существуют | да, 49/49 `words/` проверены `fs.existsSync`; 87 `actions/`, 181 `slogi/`, 89 `styhi_words/` — по `readdirSync` |
| Сумма слов по 25 предложениям | **65** (10×2 + 15×3), уникальных 49 |
| `grep Speech.speak src/app/build-sentence.tsx` | **10** вызовов (L769, 896, 917, 990, 1005, 1017, 1170, 1192, 1227, 1244) |
| `grep playWordSound` | **3** вхождения = 1 импорт (L46) + 2 вызова (L915, L1003) |
| `grep playActionSound` | **0** |
| `grep playSentenceSound` | **0** (ещё не подключено) |
| `grep SENTENCE_AUDIO` | **0** (карты нет) |
| `assets/audio/bukvi/sentences/` | папки нет |
| `git status --short` | до отчёта — пусто; после — **1 новый файл** `docs/build-sentence-audit-2026-11-03.md` |

## Что осталось за человеком

1. Записать **25** предложений → `assets/audio/bukvi/sentences/<slug>.mp3` (список — Часть 2).
2. Записать **7** фраз → `assets/audio/actions/<key>.mp3` (список — Часть 3).
3. (Опционально, P2) **49** медленных версий слов → `assets/audio/bukvi/words_slow/<slug>.mp3`.
4. Прогнать `ffprobe` по новым файлам и занести длительности в `SENTENCE_DURATIONS_MS` / `ACTION_DURATIONS_MS`; проверить инвариант «ключи карты = имена файлов».
5. После записи — `sentenceAudio.ts`, `playSentenceSound`/`stopSentenceSound` в `sounds.ts`, седьмой канал в `audioEngine.ts`, подключение в `build-sentence.tsx` (импорт `playActionSound`/`stopActionSound` + cleanup), обновить `Readme.md` и `Audio2.md`.

**Итого к записи: 32 файла** (25 предложений + 7 фраз), слов — **0**.
