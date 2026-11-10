# Новые аудио-записи (actions, styhi, слова) — отчёт (2026-10-29)

## Резюме

- **Перестановки путей не было и не требуется:** инвентаризация (блок 0) не
  подтвердила постановку «bukvi/ = слова, bukvi/words/ = буквы». В `bukvi/` —
  33 имени букв (не менялись; ffprobe совпадает с `LETTER_DURATIONS_MS`),
  в `bukvi/words/` — 84 слова. Формально сработали СТОП-условия 0.5; владелец
  подтвердил скорректированную постановку: без какой-либо перестановки букв
  и слов — **расширение** `WORD_AUDIO` 17 → 84, новые каналы `actions/` и
  `styhi/`, подключения в экранах.
- **Что сделано по блокам:** A (слова 17→84 + durations), B (actions —
  3-й канал + 87 фраз + замены TTS в 11 экранах), C (styhi — 4-й канал +
  33 стиха, `RhymeModal`), F (check-env: 5 наборов mp3). Коммиты:
  `58be4eb`, `dbf5aa4`, `8681b93`, `db2ffae`.
- Верификация E1–E4, E6 — пройдены; E5 export — 247 mp3 в бандле
  (= 33 + 84 + 87 + 33 + 10), сирот нет. Слуховая приёмка сопоставлений —
  за владельцем (см. разделы ниже).

**Постановка задачи vs факт (блок 0):**

| Постановка задачи | Факт (блок 0) |
|---|---|
| `bukvi/` — теперь здесь **слова** | В `bukvi/` — **33 файла-ИМЕНИ БУКВ** (`A.mp3`, `b.mp3`, …, `ze.mp3`), содержимое **не менялось** с утренней интеграции (ffprobe совпадает с `LETTER_DURATIONS_MS` до сотых, 200–227 кбит/с) |
| `bukvi/words/` — теперь здесь **буквы** | В `bukvi/words/` — **84 СЛОВА** (`arbuz.mp3`, …, `zmeya.mp3`) — прежние 17 + 67 новых |
| Сироты `h.mp3`/`c.mp3` в `bukvi/` «есть или нет?» | **Удалены владельцем** коммитом `ab9395b` — вопрос R6-08 закрыт самим владельцем |

this-to-date владелец делал ту же путаницу каталогов и в прошлой волне
(`docs/letters-audio-update.md` строка 18: «Владелец описал пути как
„буквы в bukvi/words, слова в bukvi" — по факту наоборот»).

При этом **реальные поставки владельца ценны и частично описаны верно:**
это не перестановка, а **добавление** трёх новых наборов + расширение слов.

## Источник факта

Владелец закоммитил `ab9395b "add audio"` (2026-10-29 17:09): +87 файлов
в `actions/`, +67 словарных mp3 в `bukvi/words/`, +33 файла в `styhi/`,
удалены `bukvi/h.mp3` и `bukvi/c.mp3`. Рабочее дерево чисто
(`git status` — 0 изменений), HEAD = `ab9395b`.

## Инвентаризация (блок 0)

| Папка | Файлов | Что | Длительности | Формат | Вес |
|---|---|---|---|---|---|
| `assets/audio/bukvi/` | 33 | имена букв (без изменений!) | 0.40–1.28 с | 44.1 кГц моно, 200–227 кбит/с | ~571 КБ |
| `assets/audio/bukvi/words/` | **84** | слова (было 17; +67 новых) | 0.56–1.68 с | 44.1 кГц моно, 200–216 кбит/с | ~1.7 МБ |
| `assets/audio/actions/` | **87** | фразы заданий/похвал/погоды (новое) | 0.64–4.56 с | 44.1 кГц моно, 195–209 кбит/с | ~3.7 КБ/файл.avg — суммарно ~3.2 МБ |
| `assets/audio/styhi/` | **33** | стихи-рифмы на буквы (новое) | **7.04–10.72 с** | 44.1 кГц моно, 193–194 кбит/с | ~6.9 МБ |

Не-mp3 файлов нет (m4a/ogg/wav отсутствуют). Два замечания к именам:

1. **`propuskaem slovo.mp3` — файл с ПРОБЕЛОМ в имени.** `require` такое
   принимает, но ключи карт стоит делать по имени без `.mp3`; имя-ключ
   тогда тоже с пробелом (`'propuskaem slovo'`) или переименовать файл —
   решение владельца.
2. **Конвенция имён в `styhi/` ОТЛИЧАЕТСЯ от `bukvi/`:**
   `Х=h` (в `bukvi` — `kh`), `Ц=c` (в `bukvi` — `ts`), `Ы=ui` (в `bukvi` — `iu`),
   `Ь=myagznak` (в `bukvi` — `soft`), `Э=eee` (в `bukvi` — `eu`).
   Слепая замена папки в require-путях по образцу `LETTER_AUDIO` даст
   неименуемые ключи; `RHYME_AUDIO` требует собственной таблицы
   33 пар буква→файл.

### bukvi/ (33 буквы) — без изменений

`A.mp3`(650) `b.mp3`(750) `ch.mp3`(500) `d.mp3`(750) `e.mp3`(600) `eu.mp3`(700)
`f.mp3`(500) `g.mp3`(750) `i.mp3`(400) `iii.mp3`(900) `iu.mp3`(1150) `je.mp3`(750)
`ka.mp3`(600) `kh.mp3`(650) `l.mp3`(650) `m.mp3`(900) `n.mp3`(650) `o.mp3`(500)
`pe.mp3`(650) `r.mp3`(500) `s.mp3`(650) `sha.mp3`(650) `sh.mp3`(650) `soft.mp3`(900)
`t.mp3`(500) `ts.mp3`(750) `tvznak.mp3`(1300) `u.mp3`(500) `v.mp3`(700)
`ya.mp3`(650) `yo.mp3`(650) `yu.mp3`(750) `ze.mp3`(650) — все значения
совпадают с существующим `LETTER_DURATIONS_MS` (скобки — мс, округление
вверх до 50). **A1/A3 в реальности не потребуются.**

### bukvi/words/ — 84 слова (ffprobe, с; округление вверх до 50 мс)

| файл | с | файл | с | файл | с |
|---|---|---|---|---|---|
| ananas | 0.720 | arbuz | 1.040 | babochka | 0.960 |
| banan | 0.640 | chainik | 0.800 | chasy | 0.800 |
| cherepaha | 0.960 | cvetok | 0.960 | cyplenok | 0.960 |
| cyrk | 0.800 | delfin | 0.640 | derevo | 0.720 |
| dom | 0.720 | edinorog | 1.040 | ejik | 0.720 |
| ekskavator | 1.200 | elka | 0.640 | enot | 0.640 |
| eskomo | 0.880 | flamingo | 0.960 | fonar | 0.880 |
| fotoapparat | 1.040 | golub | 1.360 | gorrila | 0.720 |
| grib | 0.640 | halat | 0.800 | hleb | 0.720 |
| holodilnik | 1.040 | igrushka | 0.640 | induk | 0.640 |
| jaba | 0.882 | jiraf | 0.789 | juk | 0.836 |
| koala | 0.640 | korova | 0.960 | kot | 0.560 |
| leopard | 0.880 | lev | 1.680 | limon | 0.640 |
| los | 0.720 | medved | 0.560 | mishka | 0.720 |
| morojenoe | 1.120 | mysh | 0.720 | nojnizi | 0.960 |
| noski | 0.640 | nosorog | 1.280 | oblako | 0.960 |
| olen | 0.880 | osminog | 0.880 | petuh | 0.640 |
| pingvin | 0.880 | podezd | 0.800 | pomidor | 0.960 |
| raketa | 0.640 | romashka | 0.960 | ryba | 0.640 |
| samolet | 0.880 | shapka | 0.800 | shar | 0.640 |
| shetka | 0.800 | shuka | 0.800 | slon | 0.800 |
| sobaka | 0.880 | sova | 0.960 | syr | 0.720 |
| tiger | 0.640 | tort | 0.800 | traktor | 0.880 |
| ulitka | 0.800 | utenok | 0.880 | vertolet | 1.120 |
| vezd | 0.880 | vinograd | 0.720 | volk | 0.960 |
| yabloko | 0.880 | yasherica | 1.040 | ybka | 0.720 |
| yoga | 0.640 | yogurt | 0.640 | yula | 0.720 |
| zayaz | 0.640 | zebra | 0.720 | zmeya | 0.880 |

Расчётное соответствие слово→файл (транслит владельца, сверено по
17 парам из текущего `WORD_AUDIO`; НЕ проверено на слух — приёмка за
владельцем): кот→`kot`, жираф→`jiraf`, жук→`juk`, жаба→`jaba`, зебра→`zebra`,
заяц→`zayaz`, змея→`zmeya`, индюк→`induk`, игрушка→`igrushka`, йогурт→`yogurt`,
йога→`yoga`, корова→`korova`, коала→`koala`, лев→`lev`, limon→`limon`,
леопард→`leopard`, мышка→`mishka`, медведь→`medved`, мороженое→`morojenoe`,
носорог→`nosorog`, носки→`noski`, ножницы→`nojnizi`, облако→`oblako`,
осьминог→`osminog`, олень→`olen`, пингвин→`pingvin`, петух→`petuh`,
помидор→`pomidor`, рыба→`ryba`, ромашка→`romashka`, ракета→`raketa`,
слон→`slon`, сова→`sova`, собака→`sobaka`, самолёт→`samolet`, тигр→`tiger`,
торт→`tort`, трактор→`traktor`, утёнок→`utenok`, улитка→`ulitka`,
фламинго→`flamingo`, фотоаппарат→`fotoapparat`, фонарь→`fonar`,
хлеб→`hleb`, халат→`halat`, холодильник→`holodilnik`, цветок→`cvetok`,
цыплёнок→`cyplenok`, цирк→`cyrk`, часы→`chasy`, черепаха→`cherepaha`,
чайник→`chainik`, шапка→`shapka`, шар→`shar`, щука→`shuka`, щётка→`shetka`,
подъезд→`podezd`, въезд→`vezd`, сыр→`syr`, мышь→`mysh`, лось→`los`,
эскимо→`eskomo`, экскаватор→`ekskavator`, юбка→`ybka`, юла→`yula`,
яблоко→`yabloko`, ящерица→`yasherica`.

Необработанные транслиты владельца (заметки для реализатора):
горилла→`gorrila` (одна «l»), `juk` (жук), `zayaz` (заяц, «й» выброшен),
`tiger` (тигр — «-er»), `ybka` (юбка, без «u»), `vezd` (въезд), `esk` (`eskomo`).

### styhi/ — 33 файла (ffprobe, с)

| буква | файл | с | буква | файл | с | буква | файл | с |
|---|---|---|---|---|---|---|---|---|
| А | a | 10.00 | Б | b | 7.52 | В | v | 7.28 |
| Г | g | 8.00 | Д | d | 9.52 | Е | e | 7.84 |
| Ё | yo | 7.68 | Ж | j | 8.40 | З | z | 8.32 |
| И | i | 8.08 | Й | iii | 7.92 | К | k | 8.56 |
| Л | l | 9.84 | М | m | 8.00 | Н | n | 8.16 |
| О | o | 9.28 | П | p | 8.48 | Р | r | 7.52 |
| С | s | 8.72 | Т | t | 8.96 | У | u | 8.00 |
| Ф | f | 8.80 | Х | h | 7.36 | Ц | c | 7.84 |
| Ч | ch | 7.44 | Ш | sha | 8.32 | Щ | sh | 8.88 |
| Ъ | tvznak | 9.52 | Ы | ui | 10.72 | Ь | myagznak | 9.44 |
| Э | eee | 9.12 | Ю | yu | 7.04 | Я | ya | 9.04 |

## Покрытие пулов словами (0.3)

| Пул | Уникальных слов | Покрыто записями | Остальное |
|---|---|---|---|
| `LETTER_VARIANTS` (`data/alphabet.ts`) | 84 (85 вариантов; «Медведь» у М и Ь → один файл) | **84/84 — полное покрытие** | — |
| `LETTER_WORDS` (`data/bubbles.ts`) | 102 | ~53 | ~49 — TTS-слова останутся (аист, астра, белка, барабан, вода, ворона, гора, гном, груша, дятел, ель, ежевика, зима, зонтик, ива, йо-йо, кит, коза, лиса, луна, мяч, молоко, нос, орех, пёс, птица, пицца, роза, рак, солнце, трава, тучи, утка, ухо, флаг, футбол, хомяк, хвост, цапля, чай, шоколад, щенок, коньки, этаж, ягода и др.) |
| `SNAKE_WORDS` | 34 | **34/34 — полное покрытие** | — |
| Пазлы `missing-letter.tsx` | 47 | ~20 | ~27 — TTS (панда, обезьяна, машина, поезд, робот, телефон, стул, кровать, окно, дверь, лес, река, звезда, снег, море, курица, картина, коза, морковь и др.) |
| `MOSAIC_IMAGES` | слова берутся из `LETTER_VARIANTS` | см. первую строку | — |

## TTS ↔ actions/ (0.4) — предварительное сопоставление

Всего вызовов `Speech.speak` в `src/`: 119 (включая комментарии и обёртку
`speech.ts` — значимых ~110, в 19 файлах). Кандидаты на файлы:

| Файл:строка | TTS-фраза | Кандидат в `actions/` | Примечание |
|---|---|---|---|
| game 691 | «Отлично! Ты получаешь звезду!» | `otlichnotypoluchaeshzvezdu` | точное |
| game 704 | «Вот это да! Ещё одна звезда!» | `votetodaesheodnazvezda` | близко |
| game 716 / mosaic 783 / memory 730 / missing-letter 768 / build-word 1022 / build-sentence 986 / match3 1216,1332 | «Молодец!» | `molodec` | точное |
| game 763 | «Попробуй ещё» | `poprobuiwshe` | точное |
| game 775 | «Попробуй ещё, вот эта буква» | `poprobuiwshevotetabukva` | точное |
| game 563 / bubbles 279 | «Найди букву X» (дин., 33) | `naidybukvu` | динамическая часть X — TTS дослесно или вложить файл + TTS буквы |
| missing-letter 627 | «Какая буква потерялась?» | `kakayabukvapoteralas` | точное |
| missing-letter 724/728/734 | «Три подряд!»/«Пять подряд!»/«Десять! Ты гений!» | `tripodryad`/`pyatpodryad`/`desyattigenii` | точные |
| missing-letter 829 | «Ура! Ты угадал десять слов!» | `uratiugadaldesyatslov` | точное |
| missing-letter 845 | «Не так» | `netak` | точное |
| missing-letter 897 | «Потерялась буква X» (дин., 33) | `poteryalasbukva` + TTS буквы | разбивка фразы |
| missing-letter 876 | «Попробуй ещё раз, потерялась буква X» (дин.) | `poprobuiesherazpoteryalasbikva` (+X = TTS) | вероятно, файл не содержит X — разбиение на слух не проверено, владелец |
| memory 567 | «Найди пары букв»/«…картинок» | `naidiparybukv`/`naidiparikartinok` | точные |
| mosaic 647 | «Этот кусочек сюда» | `etotkusocheksuda` | точное |
| mosaic 719 | «Собери картинку» | `soberikartinku` | близкое |
| mosaic 791/950 (+word) | «Молодец! Это кот!» | `molodeceto` + word | разбивка |
| snake 2601 | «Мяу! Догоню!» | `myaudogony` | точное |
| snake 2616 | «Ой! Застрял!» | `oyzastryal` | точное |
| snake 2700 (PRAISE) | «Отлично! Серия!», «Невероятно!» и др. | `otlichnoseria`, `neveroyatno`, `super`, `class`, `kakzdorovo`, `zdorovo`, `zdorovopoluchilos`, `uhhty`, `umniza`, `uhhty` | по списку похвал |
| snake 2760 | «Ты собрал 10 слов!» | `tysobral10slov` | точное |
| snake 2820/2827 | «Отлично! Серия!»/«Невероятно!» | `otlichnoseria`/`neveroyatno` | точные |
| snake 3357/3370/3381 | «Три звезды!»/«Быстрее!»/«Расту!» | `trizvezdy`/`byastree`/`rastu` | точные |
| snake 3862 | «Магнит!» | `magnit` | точное |
| snake 3977 | «Ищи букву!» | `ishibukvu` | точное |
| snake 4008 | «Ищи букву X» (дин.) | `ishibukvu` + TTS | разбивка |
| snake 4092 | «Кот близко!» | `kotblizko` | точное |
| snake 4102 | «Кот съел букву!» | `kotsielbukvu` | точное |
| snake 4134 | «Собери слово X. Найди букву Y» (дин.) | `coberislovo` + TTS X, `naidybukvu` + TTS Y | слитное задание — решение |
| snake 4221 | «Подарок за сегодня! Пять звёзд!» | `podarokzasegodnya5zvezd` | точное |
| snake 4254 | «Пропускаем слово» | `propuskaem slovo` | точное (файл с ПРОБЕЛОМ) |
| snake 4277 | «Молния! Быстрее!» | `molniyabistree` | близкое |
| snake 2751 | «Уровень N! Сложнее слова!» (дин.) | `uroven` + TTS | разбивка |
| snake 2402 | интро погоды (w.introLabel: «Зима», «Дождь»…) | `zima`/`sneg`/`dojd`/`tuman`/`raduga`/`solnce`/`solnechno`/`molnii`/`noch`/`osen` | погодные слои bubbles/snake |
| trace-letter 2224 | «Рисуй пальцем!» | `risuipalcem` | точное |
| trace-letter 1652 | «Нарисуй слона» (дин., 18 заданий) | `narisui` + TTS слова | разбивка |
| study 484 | «Нажми на картинку!» | `najminakartinu` | точное |
| study 795 | «Ура! Ты выучил все буквы!» | `uratyviuchilvsebukvu` | близкое |
| match3 1238 | «Умница! Все буквы собраны!» | `umnizavsebukvisobranu` | близкое |
| match3 865 | «Перетащи картинки и собери три в ряд!» | `peretashikartinkiisoberitrivryad` | точное |
| match3 1185 | «Нажми на большую бомбу!» | `najminabolshuyubombu` | точное |
| match3 1461 | «Бум! Все плитки взорвались!» | `bumvseplitkivzorvalis` | близкое |
| build-word 811 | «Попробуй этот слог» | `poprobuietotslog` | точное (слоги сами — TTS, НЕ трогать) |
| build-word 932 / snake 837 | «Собери слово X» (дин., 81 слово) | `coberislovo`/`soberislovo` + TTS X | разбивка |
| build-word 1211 | «Слот N» | `slot` | точное |
| build-sentence 768 | «Попробуй это слово» | — нет файла | TTS |
| build-sentence 892 | «Собери предложение» | — нет файла | TTS |
| word-album 101 | «Это слово ещё не собрано» | `etoslovoeshenesobrano` | точное |
| zaitsev 892 | «Этот кубик сюда» | `etotkubiksuda` | точное |
| zaitsev 430 | «Молодец! Ты прочитал X!» (дин.) | `molodectiprochital` + X | разбивка |
| zaitsev 837 | «Собери слово X» (дин.) | `coberislovo` + TTS X | разбивка |
| trophies 70 | «Заголовок. Описание» (дин., варианты) | нет | TTS |
| parent-zone 132/154/195 | «Раздел для родителей…»/«Добро пожаловать!»/«Прогресс змейки сброшен» | `razdeldlyaroditeleynajminazvezdu3raza`/`dobropojalovat`/`progreszmeikisbroshen` | точные/близкие |
| PremiumLockModal / видео-экран | «…закрыта…», «Игра открыта», «Ошибка, не удалось открыть игру», «Видео уже не просмотрено», «Играй в другие игры или посмотри видео» | `igraotkruta`, `oshibakaneudalosotkritigru`, `vidionedosmotreno`, `igraivdrugieigriiliposmotrivideo` | кандидаты (нужно сверить точные тексты экранов) |
| snake-альбом / категории | «Еда», «Животные», «Предметы», «Буква», «Все» | `eda`, `jivotnye`, `predmetu`, `bukva`, `vse` | кандидаты |

Не покрыто файлами (пример): «Попробуй это слово» (build-sentence),
«Собери предложение», «Здесь будет N слово» (дин.), динамические хвосты
(буквы/слова) внутри фраз, трофеи, `PremiumLockModal` — TTS остаётся.

## Решения владельца (после блока 0)

1. **Продолжать по скорректированной постановке** — без перестановки букв/слов:
   `WORD_AUDIO` 17 → 84 (`bukvi/words/`), каналы `actions/` и `styhi/`,
   `playActionSound`/`playRhymeSound`, подключения в экранах + cleanup.
2. **`propuskaem slovo.mp3` оставить как есть** — ключ `'propuskaem slovo'`
   (с пробелом), файл не переименовывать.
3. Остались за владельцем: слуховая приёмка «близких» сопоставлений
   и разбиений «файл + TTS-хвост» (см. таблицу 0.4).

## Правки по блокам

| ID | Файл | Что | Проверка |
|---|---|---|---|
| A2 | `src/utils/letterAudio.ts` | `WORD_AUDIO` 17 → **84** (все варианты `LETTER_VARIANTS`, «Медведь» М/Ь — один `medved.mp3`); шапка переписана (34 строки require не снимал — пути букв не тронуты) | скрипт: 84/84 файла на диске, ключи=файлы, ни один файл не остался без ключа |
| A4 | `src/utils/letterAudio.ts` | `WORD_DURATIONS_MS` 84 ключей, ffprobe 2026-10-29, округление вверх до 50 мс; прежние 17 значений не изменились (файлы не менялись) | инвариант `keys(WORD_DURATIONS)=keys(WORD_AUDIO)`; каждое значение = `ceil(факт·1000/50)` по отдельному ffprobe; `declared ≥ факт` |
| A5 | 7 экранов | вызовы `playLetterSound`/`playWordSound` не менялись (grep — те же) | grep до/после |
| B1 | `src/utils/audioEngine.ts` | `actionChannel` (3-й канал), `playActionAsset`, `stopActionSources`; `stopAllSounds` глушит три канала | tsc, прогон: molodec играется mp3, слова/буквы не обрывают фразу |
| B2 | `src/utils/actionAudio.ts` (новый) | `ACTION_AUDIO` — **87 фраз** (ключ = имя файла без `.mp3`, включая `'propuskaem slovo'` с пробелом), `getActionAudio`; `ACTION_DURATIONS_MS` — 87 длительностей (ffprobe), `getActionAudioDuration` | скрипт: 87 файлов ↔ 87 ключей ↔ 87 длительностей |
| B3 | `src/utils/sounds.ts` | `playActionSound(key)` (гейт тумблера, true/false для TTS fallback), `stopActionSound()` | tsc, прогон |
| B4 | 11 экранов: `game`, `missing-letter`, `memory`, `mosaic`, `snake`, `zaitsev-cubes`, `build-word`, `trace-letter`, `study`, `match3`, `word-album`, `parent-zone` | 41 вызов TTS заменён на `playActionSound` + fallback; динамические ("Найди букву X", "Собери слово X", «Потерялась буква X», «Уровень N», трофеи, интро погод) оставлены TTS; `PRAISE_PHRASES` змейки — 12 похвал через ключи | живой прогон: game верный ответ → `molodec.mp3` + `b.mp3` + `banan.mp3`; study подсказка → `najminakartinu.mp3` |
| B4' | `game.tsx`, `mosaic.tsx`, `snake.tsx` | цепочки «похвала → буква/слово» теперь ждут конец ФАЙЛА похвалы (`ACTION_DURATIONS + 200`) — раньше фиксированные 800 мс нарезали «Отлично! Ты получаешь звезду!» (2.64 с) следующим звуком; TTS-фолбэк сохраняет прежние 800 мс | замер: старт слова не раньше конца фразы |
| B5 | те же экраны | `stopActionSound()` в cleanup-ах `useFocusEffect`/обработчиках ухода + в цепочках перед новыми фразами | исходники |
| C1 | `audioEngine.ts` | `rhymeChannel` (4-й), `playRhymeAsset`, `stopRhymeSources`; `stopAllSounds` — четыре | tsc |
| C2 | `src/utils/rhymeAudio.ts` (новый) | `RHYME_AUDIO` — 33 стиха (конвенция styhi: h/c/ui/myagznak/eee), `getRhymeAudio`; `RHYME_DURATIONS_MS` — на будущее, сейчас не читается | ffprobe-сверка |
| C3 | `sounds.ts` | `playRhymeSound(letter)`, `stopRhymeSound()` | тc, прогон |
| C4 | `study.tsx` | `playRhyme`: файл из `styhi/`, иначе TTS с прежними onDone/onStopped/onError; подсветка строк приблизительная (правило 10 AGENTS — не обещали точную); добавлен таймер-страховка конца подсветки (mp3 не вызывает onDone); `stopRhymeSound()` в cleanup и при повторном тапе «Стих» | прогон: модалка «🎵 Стих на букву А» + fetch `styhi/a.mp3` |
| D | `build-word.tsx`, `zaitsev-cubes.tsx` | слоги НЕ тронуты: `syl.sound`/`s.sound`/`correct.sound`/`verse` остались `Speech.speak` (grep) | grep |
| F | `scripts/check-env.js` | в require-сверки добавлены `actionAudio.ts`/`rhymeAudio.ts`; пункты «фразы (actions)» и «стихи (styhi)»; сироты по-прежнему info-only | `node scripts/check-env.js` exit 0, пять строк ✓; негативный тест (переименование `molodec.mp3`) → exit 1, возврат → exit 0 |## Верификация

- **E1 tsc:** `node node_modules/typescript/bin/tsc --noEmit --pretty false` — пустой вывод (после каждого блока).
- **E2 lint:** 0 errors, **44 warnings** — ровно baseline; обе мои новые warnings (unused-константа, dep-массив) устранены.
- **E3 jest:** 8 suites / **54 passed** (обновлён `letterAudio.test.ts` под 84 записи: parity ключей, `кот→600`, null для не-алфавитного слова).
- **E4 check:** `npm.cmd --silent run check` → exit 0; блок «Ассеты» печатает **буквы 33 + слова 84 + фразы actions 87 + стихи styhi 33 + музыка 10**; единственное предупреждение — известный cmd-AutoRun (AGENTS «Звук» п. 12, влияет только на нативную сборку).
- **E5 export:** `npx.cmd expo export --platform web` exit 0; `dist` — **19 html / 21 js**; **247 mp3 = 33 буквы + 84 слова + 87 actions + 33 styhi + 10 музыка** (посчитано по файлам), `h.mp3`/`c.mp3` в бандле нет; `propuskaem slovo.mp3` (с пробелом) в бандл попал нормально.
- **E6 браузер (Metro :8081, Chrome через агент; траектория меню → /study → /game):**
  - study, тап «А» → `bukvi/A.mp3` (узел Web Audio-start #1), через `650+200` мс → `bukvi/words/arbuz.mp3` (#2; на приостановленной вкладке таймеры Chrome растянули до 89 с — механика сохранена, на видимой вкладке пауза нормальная); TTS (`speechSynthesis.speak`) — **0 вызовов**;
  - study, «Стих» → модалка, `styhi/a.mp3` fetch 200, подсветка строк текстом «Арбуз на солнышке лежит…»;
  - study, первая подсказка → `actions/najminakartinu.mp3` (файл, не TTS);
  - game, правильный ответ «Б» → `actions/molodec.mp3` + `bukvi/b.mp3` + `bukvi/words/banan.mp3`; задание раунда «Найди буква бэ/ща» — TTS (динамическое, по плану);
  - тумблер озвучки off (`@alphabet_settings` через localStorage, перезагрузка): тап «А» → **ни одного** fetch в `bukvi/`, `styhi/`, `actions/`, `speechSynthesis` не вызывался; музыка продолжила играть (отдельный тумблер — осознанное решение R6);
  - консоль чистая (только известные предупреждения RNW: `useNativeDriver`, `textShadow*`, `pointerEvents`; два `TypeError … null (reading 'x')` — артефакты моих synthetic-тапов по отсутствующему элементу до отладки тапа, не вызовы приложения).

## Не проверено и почему

- **Слух:** соответствие каждой записи фразе («близкие» `molodeceto`, `poprobuiesherazpoteryalasbikva`, `votetodaesheodnazvezda`, интонация 87 actions и 33 styhi) — агент не слышит звук; **приёмка за владельцем** (как R4-23 в прошлых волнах).
- **Стихи по буквам Ж–Я на слух** — проверен только «А» (та же механика для остальных).
- **Живой уход с экрана посреди стиха/фразы** — код закрыт (`stopRhymeSound`/`stopActionSound` во всех cleanup-ах, `stopAllSounds` гасит 4 канала), но живой прогон CleanUp не удался: SPA `history.back()` в этих условиях перезагружает страницу (document reload сам глушит Web Audio — тест ничего не показывает). В прошлой волне — то же ограничение («вкладка ушла в фон»).
- **Нативные жесты** (drag в mosaic/zaitsev, свайпы змейки) и звуки под ними — синтетикой не воспроизводятся.
- **TTS-fallback на реальном устройстве** — только браузер.

## Что не сделано и почему

- **Слоги** (`build-word`, `zaitsev-cubes`) — владелец ещё не записал, TTS-озвучка сохранена (правило задачи).
- **Слоги-фразы** «Собери слово МАШИНА» (динамические, 81 слово buildWords), «Потерялась буква X» (33) и такие же динамические — файлов нет, TTS fallback (перечень — в разделе 0.4 выше).
- **RHYME_DURATIONS_MS** — создана, не используется (точная синхронизация подсветки не обещается; задел на будущее).
- **R6-05/R6-06/R6-13/R6-16** (Ревью 6) — вне этой задачи (Wave 2).

## Коммиты

| Коммит | Блок |
|---|---|
| `58be4eb` | A: WORD_AUDIO 17→84, WORD_DURATIONS_MS 84 (ffprobe) |
| `dbf5aa4` | B: actions — ACTION_AUDIO, actionChannel, playActionSound, замены в 11 экранах |
| `8681b93` | C: styhi — RHYME_AUDIO, rhymeChannel, playRhymeSound, RhymeModal |
| `db2ffae` | F: check-env — 5 наборов mp3 |

Откат любого блока — `git revert <hash>`; блоки B/C опираются только на свои ассеты
(кроме `stopAllSounds`, который знает про все 4 канала — при откате B и C вместе с A
нужно revertить в обратном порядке C → B → A). AsyncStorage не тронут.
