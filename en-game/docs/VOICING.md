# VOICING.md — озвучка «Буквоши EN»

Задания игры — русский голос (`ru-RU`, записи в `assets/audio/actions/`),
английские буквы/слова — **записи владельца** (волна 2026-11-23: 26 букв +
130 слов подключены, карты в `src/utils/letterAudio.ts`). Пока записи для
чего-то нет — TTS fallback (`en-US` для букв/слов/слогов, `ru-RU` для заданий,
см. `src/utils/sounds.ts` / `voiceSequence.ts`).

## Формат записей (как в русской версии)

- **mp3, 44.1 кГц, моно, 190–230 кбит/с**
- имя файла — **латиницей, строчными**, дефис вместо пробела: `ice-cream.mp3`
- при добавлении записи — заполнить карту **и** таблицу длительностей
  (ffprobe, округление вверх до 50 мс), иначе склейки «буква → слово»
  наложатся друг на друга.

Куда что класть (все пути — от папки `en-game/`):

| Что | Папка | Карта в коде |
|---|---|---|
| §1 Буквы A–Z | `assets/audio/en/letters/` | `LETTER_AUDIO` + `LETTER_DURATIONS_MS` (`src/utils/letterAudio.ts`) |
| §2 Слова | `assets/audio/en/words/` | `WORD_AUDIO` + `WORD_DURATIONS_MS` (`src/utils/letterAudio.ts`) |
| §4 Слоги | `assets/audio/en/syllables/` | `SYLLABLE_AUDIO` + `SYLLABLE_DURATIONS_MS` (`src/utils/syllableAudio.ts`) |
| §5 Русские фразы | `assets/audio/actions/` | `ACTION_AUDIO` (`src/utils/actionAudio.ts`) |

Стихи (бывший §3) — **удалены из EN-версии** (решение владельца 2026-11-23):
модалка «Стих», канал `rhyme` и данные `RHYMES` выпилены, записывать ничего
не нужно.

---

## §1. Буквы A–Z — ✅ ЗАПИСАНО (26, 2026-11-23)

Файлы `assets/audio/en/letters/a.mp3` … `z.mp3`, карта `LETTER_AUDIO`
заполнена, длительности замерены ffprobe. Больше ничего не нужно.

## §2. Слова — ✅ ЗАПИСАНО (130, 2026-11-23)

Файлы `assets/audio/en/words/<слово>.mp3`, карта `WORD_AUDIO` заполнена
(ключ — слово строчными, пробелы → дефис), длительности замерены.

**Дозаписать 4 слова** (не вошли в первую партию — они есть в пулах «Мемори»,
«Найди букву», match3, но файла нет; пока их читает TTS):

| Слово | Где играет | Файл |
|---|---|---|
| Moon | Мемори, match3, «Найди букву» | `assets/audio/en/words/moon.mp3` |
| Tree | Мемори, match3 | `assets/audio/en/words/tree.mp3` |
| Flower | Мемори, match3, Рисовалка | `assets/audio/en/words/flower.mp3` |
| Carrot | «Буква потерялась» | `assets/audio/en/words/carrot.mp3` |

После записи: добавить в `WORD_AUDIO` + `WORD_DURATIONS_MS` и убрать слово
из `PENDING_WORDS` в `src/utils/letterAudio.test.ts` — тест вернёт полное
покрытие.

---

## §4. Слоги — как учат по-английски и что записать

### Схема (принята для EN)

В английском ребёнка учат делить слово по **гласным с последующим
согласным** и читать «кусочки-ри́мы», а не буквы по одной:

- **VC/CV** (закрытый слог): `RAB·BIT`, `BUT·TER·FLY`, `EL·E·PHANT` —
  гласная в закрытом слоге звучит кратко;
- **V/CV** (открытый слог): `TI·GER`, `BA·NA·NA`, `MO·TOR·BIKE` — гласная
  «в своём имени» (ti = «тай»);
- односложные слова не делятся: `CAT`, `FISH`, `HOUSE` — это целый слог;
- слог озвучивается **так, как он звучит внутри слова** (reduced), а не как
  отдельное слово: `ter` в `watermelon` — «тэ(р)», не «тёр» сам по себе;
- односложные «слоги», совпадающие с целым словом (`cat`, `fish`…),
  **отдельными файлами не пишутся** — их играет запись слова из §2
  (`playSyllableSound` сам подхватывает `WORD_AUDIO`);
- одинарные гласные (`a`, `e`, `i`, `o`, `u`) играются **записью буквы** из §1
  (для гласной имя буквы = звук открытого слога).

### Что записать — 76 файлов

Односложные `moon` и `tree` в списке нет: это целые слова — после
дозаписи §2 их играет запись слова (файл не дублируется).

Папка: **`en-game/assets/audio/en/syllables/`**, имена — слог строчными:

| # | Файл | Слоги из слов |
|---|---|---|
| 1 | `air.mp3` | AIR·PLANE |
| 2 | `ap.mp3` | AP·PLE |
| 3 | `ba.mp3` | BA·NA·NA |
| 4 | `bal.mp3` | BAL·LOON |
| 5 | `bas.mp3` | BAS·KET·BALL |
| 6 | `ber.mp3` | STRAW·BER·RY |
| 7 | `bike.mp3` | MO·TOR·BIKE |
| 8 | `bit.mp3` | RAB·BIT |
| 9 | `bow.mp3` | RAIN·BOW |
| 10 | `bra.mp3` | ZE·BRA |
| 11 | `but.mp3` | BUT·TER·FLY |
| 12 | `cher.mp3` | CHER·RY |
| 13 | `cop.mp3` | HEL·I·COP·TER |
| 14 | `corn.mp3` | U·NI·CORN |
| 15 | `cream.mp3` | ICE·CREAM |
| 16 | `da.mp3` | PAN·DA |
| 17 | `dow.mp3` | WIN·DOW |
| 18 | `dy.mp3` | TED·DY |
| 19 | `el.mp3` | EL·E·PHANT |
| 20 | `er.mp3` | FLOW·ER |
| 21 | `et.mp3` | ROCK·ET |
| 22 | `flow.mp3` | FLOW·ER |
| 23 | `fly.mp3` | BUT·TER·FLY |
| 24 | `ger.mp3` | TI·GER |
| 25 | `gi.mp3` | GI·RAFFE |
| 26 | `guin.mp3` | PEN·GUIN |
| 27 | `hel.mp3` | HEL·I·COP·TER |
| 28 | `ice.mp3` | ICE·CREAM |
| 29 | `ket.mp3` | BAS·KET·BALL |
| 30 | `ki.mp3` | KI·WI |
| 31 | `ko.mp3` | KO·A·LA |
| 32 | `la.mp3` | KO·A·LA |
| 33 | `le.mp3` | LE·MON |
| 34 | `li.mp3` | LI·ON |
| 35 | `lice.mp3` | PO·LICE |
| 36 | `lin.mp3` | VI·O·LIN |
| 37 | `lip.mp3` | TU·LIP |
| 38 | `lo.mp3` | XY·LO·PHONE |
| 39 | `loon.mp3` | BAL·LOON |
| 40 | `mel.mp3` | WA·TER·MEL·ON |
| 41 | `mo.mp3` | MO·TOR·BIKE |
| 42 | `mon.mp3` | LE·MON, MON·KEY |
| 43 | `mush.mp3` | MUSH·ROOM |
| 44 | `na.mp3` | BA·NA·NA |
| 45 | `ni.mp3` | U·NI·CORN |
| 46 | `oc.mp3` | OC·TO·PUS |
| 47 | `on.mp3` | WA·TER·MEL·ON, LI·ON |
| 48 | `pan.mp3` | PAN·DA |
| 49 | `pen.mp3` | PEN·GUIN |
| 50 | `phant.mp3` | EL·E·PHANT |
| 51 | `plane.mp3` | AIR·PLANE |
| 52 | `ple.mp3` | AP·PLE |
| 53 | `po.mp3` | PO·LICE |
| 54 | `pus.mp3` | OC·TO·PUS |
| 55 | `rab.mp3` | RAB·BIT |
| 56 | `raffe.mp3` | GI·RAFFE |
| 57 | `range.mp3` | O·RANGE |
| 58 | `rock.mp3` | ROCK·ET |
| 59 | `room.mp3` | MUSH·ROOM |
| 60 | `ry.mp3` | STRAW·BER·RY, CHER·RY |
| 61 | `straw.mp3` | STRAW·BER·RY |
| 62 | `ted.mp3` | TED·DY |
| 63 | `ter.mp3` | WA·TER·MEL·ON, BUT·TER·FLY, HEL·I·COP·TER |
| 64 | `ti.mp3` | TI·GER |
| 65 | `tle.mp3` | TUR·TLE |
| 66 | `to.mp3` | OC·TO·PUS |
| 67 | `tor.mp3` | MO·TOR·BIKE |
| 68 | `tu.mp3` | TU·LIP |
| 69 | `tur.mp3` | TUR·TLE |
| 70 | `vi.mp3` | VI·O·LIN |
| 71 | `wa.mp3` | WA·TER·MEL·ON |
| 72 | `wi.mp3` | KI·WI |
| 73 | `win.mp3` | WIN·DOW |
| 74 | `xy.mp3` | XY·LO·PHONE |
| 75 | `yo.mp3` | YO·YO |
| 76 | `ze.mp3` | ZE·BRA |

Приоритет: `moon`/`tree`/`flower`/`carrot` из §2 выше слогов (они читаются
целыми словами чаще). Слоги — приоритет после §5.

Подключение:

```ts
// src/utils/syllableAudio.ts
export const SYLLABLE_AUDIO: Record<string, number> = {
  air: require('../../assets/audio/en/syllables/air.mp3'),
  ap: require('../../assets/audio/en/syllables/ap.mp3'),
  // …все 76
};
export const SYLLABLE_DURATIONS_MS: Record<string, number> = {
  air: 500, // ffprobe, округление вверх до 50 мс — читает match3 (пауза между слогами)
  // …
};
```

Читатели слогов: `match3.tsx` (тап по плитке — слоги через
`playSyllableSound`, пауза — `getSyllableDuration`), `memory.tsx` (баннер
слогов). Односложные (`cat`…) и одиночные гласные карты не требуют —
их играют записи слов/букв (см. `sounds.ts` → `playSyllableSound`).

---

## §5. Русские фразы-задания

Записи уже есть в `assets/audio/actions/` (96 фраз — таскаются из русской
версии). **Не хватает** (в русской версии те же слоты молчат — решение
владельца; для EN можно записать вместе с русскими):

| Ключ | Где звучит | Текст |
|---|---|---|
| `naydiipokazhi` | меню — карточка «Найди и покажи» | «Найди и покажи» |
| `memori` | меню — карточка «Мемори» | «Мемори» |
| `trivryad` | меню — карточка «3 в ряд» | «3 в ряд» |
| `premiumzakrytanaydiipokazhi` | PremiumLockModal | «„Найди и покажи" закрыта. Открой за звёзды или посмотри видео.» |

---

## Чек-лист подключения

1. Дозаписать 4 слова §2 → `WORD_AUDIO` + `WORD_DURATIONS_MS` → убрать из
   `PENDING_WORDS` в `letterAudio.test.ts`.
2. Записать слоги §4 → заполнить `SYLLABLE_AUDIO` + `SYLLABLE_DURATIONS_MS`.
3. Проверки: `node node_modules/typescript/bin/tsc --noEmit --pretty false -p tsconfig.json`,
   `node node_modules/jest/bin/jest.js` (тесты `letterAudio.test.ts`,
   `voiceSequence.test.ts` следят за полнотой карт и дублями файлов).
