# Интеграция новых записей — отчёт (2026-10-30, коммиты aa3d33d / f05a54a / a6f8086)

Аудит-ТЗ: `Audio2.md` от 2026-10-30 (102 слова + 27 слогов). Экраны не
правились — `playWordSound`/`playSyllableSound` подхватили ключи автоматически
(правило 21 AGENTS.md: «как только ключ появляется в карте — mp3 играет»).

## Резюме

- **Записано владельцем: 102/102 слова, 27/27 слогов** — покрытие полное.
- Добавлено в `WORD_AUDIO`/`WORD_DURATIONS_MS`: **102 ключа** (84 → 186).
- Добавлено в `SYLLABLE_AUDIO`/`SYLLABLE_DURATIONS_MS`: **27 ключей** (128 → 155).
- Пропущено (TTS fallback): **0 слов, 0 слогов**.
- Имена отличаются от `Audio2.md`: только **аист** — владелец записал его под
  GUID-именем `d33bac5cba2a367adc085ad4a7c7a895_9a961128-e16f-40bc-a268-ce031e5fbfdf.mp3`;
  подтверждено владельцем («это аист»), переименован `git mv` в `aist.mp3`.
  Любопытно: GUID — это content-hash-префикс самого mp3 (Metro в `dist/` дал
  `aist.d33bac5cba2a367adc085ad4a7c7a895.mp3` — то же начало).
- Особые случаи: сирота `slogi/koshka.mp3` (осталась вне карты — решение
  владельца), `shcha/tye` (записаны на свободных именах, как рекомендовано),
  группа 1 EASY (записана вся, вопреки «по желанию»).
- Стоп-условия блока 0: **ни одно не сработало** (все файлы mp3 44.1 кГц моно;
  имена транслит после переименования аиста; `sha.mp3`/`te.mp3` не
  перезаписаны — замер 0.64 c совпал с картой).

## Инвентаризация (блок 0)

### Слова — 102/102 (папка `bukvi/words/`, карта `WORD_AUDIO`)

| Слово | Audio2.md имя | Фактическое имя | Длит., с | Записано? |
|---|---|---|---|---|
| аист | aist.mp3 | aist.mp3 (переименован из GUID-имени) | 0.880 | да |
| астра | astra.mp3 | astra.mp3 | 0.720 | да |
| бабушка | babushka.mp3 | babushka.mp3 | 1.200 | да |
| барабан | baraban.mp3 | baraban.mp3 | 0.880 | да |
| бежит | bejit.mp3 | bejit.mp3 | 0.720 | да |
| белка | belka.mp3 | belka.mp3 | 0.640 | да |
| брат | brat.mp3 | brat.mp3 | 0.880 | да |
| цапля | caplya.mp3 | caplya.mp3 | 1.040 | да |
| чай | chay.mp3 | chay.mp3 | 0.640 | да |
| чинит | chinit.mp3 | chinit.mp3 | 0.960 | да |
| читает | chitaet.mp3 | chitaet.mp3 | 0.640 | да |
| дети | deti.mp3 | deti.mp3 | 0.880 | да |
| девочка | devochka.mp3 | devochka.mp3 | 0.720 | да |
| дождь | dojd.mp3 | dojd.mp3 | 0.480 | да |
| дома | doma.mp3 | doma.mp3 | 0.640 | да |
| дверь | dver.mp3 | dver.mp3 | 0.480 | да |
| дятел | dyatel.mp3 | dyatel.mp3 | 0.640 | да |
| ежевика | ejevika.mp3 | ejevika.mp3 | 0.880 | да |
| ель | el.mp3 | el.mp3 | 0.640 | да |
| ест | est.mp3 | est.mp3 | 0.720 | да |
| этаж | etaj.mp3 | etaj.mp3 | 1.040 | да |
| флаг | flag.mp3 | flag.mp3 | 0.960 | да |
| футбол | futbol.mp3 | futbol.mp3 | 0.960 | да |
| гном | gnom.mp3 | gnom.mp3 | 0.720 | да |
| гора | gora.mp3 | gora.mp3 | 0.640 | да |
| груша | grusha.mp3 | grusha.mp3 | 0.880 | да |
| хомяк | homyak.mp3 | homyak.mp3 | 0.880 | да |
| хвост | hvost.mp3 | hvost.mp3 | 0.720 | да |
| идёт | idet.mp3 | idet.mp3 | 0.560 | да |
| играет | igraet.mp3 | igraet.mp3 | 0.720 | да |
| играют | igrayut.mp3 | igrayut.mp3 | 0.640 | да |
| ива | iva.mp3 | iva.mp3 | 0.720 | да |
| картина | kartina.mp3 | kartina.mp3 | 0.880 | да |
| кит | kit.mp3 | kit.mp3 | 0.560 | да |
| книгу | knigu.mp3 | knigu.mp3 | 0.640 | да |
| коньки | konki.mp3 | konki.mp3 | 1.040 | да |
| кошка | koshka.mp3 ⚠ прим. 2 | koshka.mp3 | 0.960 | да |
| кость | kost.mp3 | kost.mp3 | 0.720 | да |
| кота | kota.mp3 | kota.mp3 | 0.560 | да |
| коза | koza.mp3 | koza.mp3 | 0.880 | да |
| кровать | krovat.mp3 | krovat.mp3 | 1.120 | да |
| курица | kurica.mp3 | kurica.mp3 | 0.880 | да |
| лает | laet.mp3 | laet.mp3 | 0.720 | да |
| лес | les.mp3 | les.mp3 | 0.640 | да |
| летит | letit.mp3 | letit.mp3 | 0.880 | да |
| лиса | lisa.mp3 | lisa.mp3 | 0.720 | да |
| ловит | lovit.mp3 | lovit.mp3 | 0.720 | да |
| луна | luna.mp3 | luna.mp3 | 0.720 | да |
| мальчик | malchik.mp3 | malchik.mp3 | 0.560 | да |
| мама | mama.mp3 | mama.mp3 | 0.640 | да |
| машина | mashina.mp3 | mashina.mp3 | 1.040 | да |
| моет | moet.mp3 | moet.mp3 | 0.640 | да |
| молоко | moloko.mp3 | moloko.mp3 | 0.960 | да |
| море | more.mp3 | more.mp3 | 0.880 | да |
| морковь | morkov.mp3 | morkov.mp3 | 0.960 | да |
| мяч | myach.mp3 | myach.mp3 | 0.640 | да |
| мышку | myshku.mp3 | myshku.mp3 | 0.560 | да |
| нос | nos.mp3 | nos.mp3 | 0.640 | да |
| обезьяна | obezyana.mp3 | obezyana.mp3 | 1.040 | да |
| окно | okno.mp3 | okno.mp3 | 0.640 | да |
| оля | olya.mp3 | olya.mp3 | 0.720 | да |
| орех | oreh.mp3 | oreh.mp3 | 0.640 | да |
| панда | panda.mp3 | panda.mp3 | 0.640 | да |
| папа | papa.mp3 | papa.mp3 | 0.880 | да |
| пёс | pes.mp3 | pes.mp3 | 0.720 | да |
| пьёт | pet.mp3 | pet.mp3 | 0.560 | да |
| пицца | picca.mp3 | picca.mp3 | 0.960 | да |
| поёт | poet.mp3 | poet.mp3 | 0.960 | да |
| поезд | poezd.mp3 | poezd.mp3 | 0.960 | да |
| птица | ptica.mp3 | ptica.mp3 | 0.640 | да |
| рак | rak.mp3 | rak.mp3 | 0.640 | да |
| раму | ramu.mp3 | ramu.mp3 | 0.720 | да |
| река | reka.mp3 | reka.mp3 | 1.360 | да |
| рисует | risuet.mp3 | risuet.mp3 | 0.720 | да |
| робот | robot.mp3 | robot.mp3 | 0.560 | да |
| роза | roza.mp3 | roza.mp3 | 0.880 | да |
| рыбу | rybu.mp3 | rybu.mp3 | 0.560 | да |
| шарф | sharf.mp3 | sharf.mp3 | 0.640 | да |
| шарик | sharik.mp3 | sharik.mp3 | 0.960 | да |
| щенок | shenok.mp3 | shenok.mp3 | 0.880 | да |
| шоколад | shokolad.mp3 | shokolad.mp3 | 0.880 | да |
| снег | sneg.mp3 | sneg.mp3 | 1.200 | да |
| солнце | solnce.mp3 | solnce.mp3 | 0.880 | да |
| спит | spit.mp3 | spit.mp3 | 1.040 | да |
| стул | stul.mp3 | stul.mp3 | 1.120 | да |
| суп | sup.mp3 | sup.mp3 | 0.640 | да |
| светит | svetit.mp3 | svetit.mp3 | 0.720 | да |
| телефон | telefon.mp3 | telefon.mp3 | 0.720 | да |
| трава | trava.mp3 | trava.mp3 | 0.640 | да |
| тучи | tuchi.mp3 | tuchi.mp3 | 0.960 | да |
| ухо | uho.mp3 | uho.mp3 | 0.640 | да |
| утка | utka.mp3 | utka.mp3 | 0.720 | да |
| варит | varit.mp3 | varit.mp3 | 0.560 | да |
| вместе | vmeste.mp3 | vmeste.mp3 | 0.640 | да |
| вода | voda.mp3 | voda.mp3 | 0.960 | да |
| ворона | vorona.mp3 | vorona.mp3 | 0.640 | да |
| вяжет | vyajet.mp3 | vyajet.mp3 | 1.040 | да |
| ягода | yagoda.mp3 | yagoda.mp3 | 0.640 | да |
| йо-йо | yoyo.mp3 | yoyo.mp3 | 0.720 | да |
| зима | zima.mp3 | zima.mp3 | 0.640 | да |
| зонтик | zontik.mp3 | zontik.mp3 | 0.560 | да |
| звезда | zvezda.mp3 | zvezda.mp3 | 1.040 | да |

Ключ = слово в нижнем регистре ровно как в данных (`'книгу'`, `'рыбу'`,
`'раму'`, `'пьёт'` — словоформы; `'йо-йо'` — с дефисом, свойство в кавычках).

### Слоги — 27/27 (папка `slogi/`, карта `SYLLABLE_AUDIO`)

| Слог | Audio2.md имя | Фактическое имя | Длит., с | Записано? |
|---|---|---|---|---|
| дом | dom.mp3 | dom.mp3 | 0.48 | да |
| ель | el.mp3 | el.mp3 | 0.56 | да |
| мяч | myach.mp3 | myach.mp3 | 0.48 | да |
| кит | kit.mp3 | kit.mp3 | 0.64 | да |
| лев | lev.mp3 | lev.mp3 | 0.56 | да |
| слон | slon.mp3 | slon.mp3 | 0.88 | да |
| сыр | syr.mp3 | syr.mp3 | 0.56 | да |
| торт | tort.mp3 | tort.mp3 | 0.56 | да |
| кот | kot.mp3 | kot.mp3 | 0.56 | да |
| ка | ka.mp3 | ka.mp3 | 0.72 | да |
| га | ga.mp3 | ga.mp3 | 0.72 | да |
| зе | ze.mp3 | ze.mp3 | 0.72 | да |
| бра | bra.mp3 | bra.mp3 | 0.72 | да |
| бла | bla.mp3 | bla.mp3 | 0.56 | да |
| ски | ski.mp3 | ski.mp3 | 0.88 | да |
| ну | nu.mp3 | nu.mp3 | 0.72 | да |
| до | do.mp3 | do.mp3 | 0.56 | да |
| ту | tu.mp3 | tu.mp3 | 0.64 | да |
| фа | fa.mp3 | fa.mp3 | 0.56 | да |
| мя | mya.mp3 | mya.mp3 | 0.64 | да |
| тя | tya.mp3 | tya.mp3 | 0.64 | да |
| си | si.mp3 | si.mp3 | 0.48 | да |
| ща | shcha.mp3 (свободное) | shcha.mp3 | 0.56 | да |
| чу | chu.mp3 | chu.mp3 | 0.56 | да |
| те | tye.mp3 (свободное) | tye.mp3 | 0.88 | да |
| ве | ve.mp3 | ve.mp3 | 0.64 | да |
| бе | be.mp3 | be.mp3 | 0.56 | да |

### Прочие проверки блока 0

- **Формат:** все 342 файла `words/` + `slogi/` — mp3, 44.1 кГц, моно
  (ffprobe-прогон по всем). Не-mp3 нет.
- **Старые 84 слова не перезаписаны:** 10 контрольных (`arbuz`, `dom`, `lev`,
  `ryba`, `golub`, `syr`, `shuka`, `elka`, `mysh`, `mama-набор`) — ffprobe
  совпал с картой до миллисекунды.
- **`sha.mp3`/`te.mp3` не перезаписаны:** 0.64 c обеих (карта: 650 мс); у
  `shcha.mp3`/`tye.mp3` свои длительности (0.56/0.88).
- **Сирота `slogi/koshka.mp3`:** на месте (0.40 c, 226 kbps), вне карты.
  Слово «КОШКА» записано отдельным файлом `bukvi/words/koshka.mp3` (0.96 c) —
  папки разные, конфликта нет, ключ `'кошка'` добавлен.

## Правки

| ID | Файл | Что | Проверка |
|---|---|---|---|
| A | `src/utils/letterAudio.ts` | +102 ключа `WORD_AUDIO`, +102 `WORD_DURATIONS_MS`, шапки-комментарии обновлены (186 слов, ffprobe 2026-10-30) | tsc 0, grep 186 × `bukvi/words/` |
| A | `src/utils/letterAudio.test.ts`, `src/utils/voiceSequence.test.ts` | контракты тестов под новое покрытие: 84→186, минимум 600→500 мс, «панда» теперь с записью (фикстура → «маша»), пулы-ключи на месте | jest 68/68 |
| B | `src/utils/syllableAudio.ts` | +27 ключей +27 длительностей, шапка (сирота, `shcha`/`tye`) | tsc 0, 155 ключей | 
| B | `src/utils/syllableAudio.test.ts` | новый: инвариант ключей, группы 1–3, запрет коллизий «ша»/«тё» | jest |
| C | `scripts/check-env.js` | сироты mp3 — единый цикл по 6 папкам (было: только bukvi+slogi); крошечный подсчёт по `require`-путям сохранён | exit 0; негативный тест aist.mp3 → exit 1 |
| E | `Audio2.md` | статусы «все записаны» | git diff ≤ 30 строк |

## Верификация (D1–D7)

- **tsc**: 0 ошибок (пустой вывод).
- **lint**: 0 errors, 44 warnings (фоновый уровень не вырос; новые данные не дали ни одного).
- **jest**: 68/68 (10 сьюитов; было 9 сьюитов/у 61 — +1 новый `syllableAudio.test.ts`).
- **`npm.cmd run check`**: exit 0 — «слова: 186 mp3», «слоги: 155 mp3», сирота koshka — предупреждением.
- **`npx.cmd expo export --platform web`**: exit 0, **21 чанк, 19 маршрутов**;
  в `dist/assets/…`: 186 mp3 слов + 155 mp3 слогов (имена Metro `имя.<hash>.mp3`).
- **Браузер** (статика `dist/`, chromium): `bubbles`, `zaitsev-cubes`,
  `build-word`, `build-sentence`, `missing-letter` — рендерятся, **консоль
  без ошибок** (только известный warning `useNativeDriver` на вебе).
- **git status**: только ожидаемые файлы + незакоммиченное владельца
  (`Pictures.md`, `assets/icons/`, `assets/videos/forLive/`, `docs/pictures-audit.md`) — не тронуто.

## Не проверено и почему

- **На слух** (что «аист» звучит как «аист», а не как «астра»; тон записей;
  «щи/те» — правильные слоги) — нужен владелец. Существующие правила
  медленных подсказок не проверялись: долгий тап по кубику — TTS осознанно.
- **Native (Android/iOS)** — не запускалось (по ограничениям задачи).
- **Интерактивное воспроизведение в headless-браузере** — синтетические тапы
  не проходят PanResponder; вместо этого прослушивание/прозвон — за
  владельцем, а связка «ключ в карте → mp3 на экране» проверена тестами
  (`letterAudio.test.ts`/`syllableAudio.test.ts`: ключи всех пулов на месте).

## Что не сделано и почему

- **`playSyllableSound` → fallback в `WORD_AUDIO`** — не нужно: оба набора
  записаны целиком (6 из 9 слов группы 1 уже и так в `WORD_AUDIO`), а если
  владельцу понадобится — отдельная задача кода (в бэклоге, как решено в ТЗ).
- **Долгий тап по кубику-дистрактору** остаётся TTS (`rate 0.5/0.8` — mp3
  на rate 1 растянуть нельзя, правило аудита).
- **Сирота `slogi/koshka.mp3`** — решение владельца (файл не тронут,
  `check-env.js` напоминает предупреждением).
- **Предложения целиком** (build-sentence читает фразу TTS) — вне аудита,
  записей нет, не запрашивались.
