# Стихи «Собери слово» (build-word) — очередь на озвучку

**Дата:** 2026-11-03
**Источник данных:** `src/data/buildWords.ts` — `BUILD_WORDS_MAIN` (81) + `BUILD_WORDS_EASY` (8) = 89 слов
**Назначение:** озвучка стиха-двустишия, который звучит при тапе «🎵 Стих» на карточке победы (`handleVersePress`)
**Статус:** ✅ записано владельцем 2026-11-03 (89 mp3) и внедрено: `verseAudio.ts` + канал `verseChannel` + `playVerseSound` (см. «Как подключить»)
**Канал:** `verseChannel` (шестой голосовой канал; стишок «один голосовой поток» — перед стихом гасятся остальные mp3-каналы)

## Как это работает сейчас

Кнопка «🎵 Стих» на празднике (`handleVersePress` в `src/app/build-word.tsx`) играет стих записью `playVerseSound(word.text)` из `assets/audio/styhi_words/` (карта `VERSE_AUDIO` в `src/utils/verseAudio.ts`); при `played === false` (записи нет / движок недоступен / тумблер «Включить озвучку» выключен) — `reportMissingVoice('verse', …)` — тишина, без TTS-подмены (решение владельца). До записи (волна аудио build-word 2026-11-03, `docs/build-word-audit-2026-11-03.md`) кнопка молчала с DEV-репортом, ещё раньше читала стих TTS.

## Конвенция файлов

- Папка: `assets/audio/styhi_words/` (новый набор — по аналогии с `assets/audio/styhi/`, где лежат 33 стиха на буквы Алфавита; не путать, см. «Ограничения»).
- Имя файла: `<slug>.mp3`, slug = **ключ слова в `WORD_AUDIO`** (`src/utils/letterAudio.ts`) = фактическое имя файла слова в `assets/audio/bukvi/words/`. Один slug ведёт и к слову, и к его стиху. Все 89 слов пула есть в `WORD_AUDIO` ⇒ **все slug'и — существующие («OK»), новых slug'ей 0.**
- Формат: mp3, 44.1 кГц моно, 128–192 kbps (как остальные записи владельца); ~200 мс тишины до/после; ожидаемая длительность ≈ длина текста × 80 мс (фактическую замерить ffprobe и внести в `VERSE_DURATIONS_MS` с округлением вверх до 50 мс — конвенция карт проекта).
- Стихи в таблице «двухстрочные»: в `verse` стоит `\n`, в таблице он показан как `<br>`; колонка «Длина текста» = `verse.length` (включая служебный `\n` — 1 символ).

## Таблица стихов (89)

| № | Слово | Slug | Файл для записи | Длина текста (симв.) | Стих (текст) |
|---:|---|---|---|---:|---|
| 1 | АРБУЗ | arbuz | `styhi_words/arbuz.mp3` | 55 | Как арбуз большой и крут,<br>Съешь кусочек — сладость тут! |
| 2 | РЫБА | ryba | `styhi_words/ryba.mp3` | 49 | Рыба в речке плескалась,<br>Хвостиком нам улыбалась. |
| 3 | ЛУНА | luna | `styhi_words/luna.mp3` | 51 | Луна взошла — укрылись сны,<br>Светят звёзды с высоты. |
| 4 | КОШКА | koshka | `styhi_words/koshka.mp3` | 39 | Кошка молочко пила,<br>И мурлыкать начала. |
| 5 | РОЗА | roza | `styhi_words/roza.mp3` | 48 | Алая роза — красавица,<br>Капелькой росы умывается. |
| 6 | ВИШНЯ | vishnya | `styhi_words/vishnya.mp3` | 62 | Спелая вишенка — как серёжка,<br>Сорви и съешь — совсем немножко! |
| 7 | ЁЖИК | ejik | `styhi_words/ejik.mp3` | 40 | Ёжик по лесу идёт,<br>Грибы на спине несёт. |
| 8 | ЗЕБРА | zebra | `styhi_words/zebra.mp3` | 61 | Зебра — как пешеходный переход,<br>Чёрно-белые полоски — вперёд! |
| 9 | ЛИСА | lisa | `styhi_words/lisa.mp3` | 51 | Хитрая лиса — рыжий бок,<br>По тропинке — скок-поскок! |
| 10 | ЛОЖКА | lozhka | `styhi_words/lozhka.mp3` | 41 | Ложкой суп я помешаю,<br>Кашу ложкою съедаю. |
| 11 | ЧАШКА | chashka | `styhi_words/chashka.mp3` | 42 | Чашка — чайку налей,<br>Гостей скорей согрей. |
| 12 | ЗИМА | zima | `styhi_words/zima.mp3` | 54 | Зима пришла — снежок идёт,<br>Санки катать детвора зовёт. |
| 13 | ГРУША | grusha | `styhi_words/grusha.mp3` | 39 | Груша спелая висит,<br>Сочным боком манит. |
| 14 | БАНАН | banan | `styhi_words/banan.mp3` | 63 | Банан — как жёлтый месяц, улыбка,<br>Очистим и съедим без запинки. |
| 15 | МОРКОВЬ | morkov | `styhi_words/morkov.mp3` | 55 | Зайка морковку тянет: «Ура!»,<br>Хрустит оранжевым с утра. |
| 16 | ЦВЕТОК | cvetok | `styhi_words/cvetok.mp3` | 49 | Расцвёл на клумбе цветок,<br>Пчёлке — сладкий медок. |
| 17 | ПОЕЗД | poezd | `styhi_words/poezd.mp3` | 43 | Паровоз, паровоз,<br>Что в себе ты нам привёз? |
| 18 | ПЧЕЛА | pchela | `styhi_words/pchela.mp3` | 41 | Жу-жу-жу, жу-жу-жу,<br>Мёд цветочный я несу. |
| 19 | КРОЛИК | krolik | `styhi_words/krolik.mp3` | 55 | Пушистый кролик — прыг-скок,<br>Морковку съел — за уголок. |
| 20 | МЕДВЕДЬ | medved | `styhi_words/medved.mp3` | 59 | Мишка косолапый по лесу идёт,<br>Шишки собирает, песенку поёт. |
| 21 | МАШИНА | mashina | `styhi_words/mashina.mp3` | 43 | Би-би! Машина мчится,<br>Куда угодно домчится! |
| 22 | МОЛОКО | moloko | `styhi_words/moloko.mp3` | 52 | Молочко в тарелке кота,<br>Мурчит от радости — красота! |
| 23 | КОРОВА | korova | `styhi_words/korova.mp3` | 38 | Корова травку жуёт,<br>Молока много даёт. |
| 24 | СОБАКА | sobaka | `styhi_words/sobaka.mp3` | 47 | Собака — храбрый пёс,<br>Гав-гав — и кости принёс! |
| 25 | КУРИЦА | kurica | `styhi_words/kurica.mp3` | 45 | Ко-ко-ко, курица-ряба,<br>Снесла яичко — забава! |
| 26 | КАРТИНА | kartina | `styhi_words/kartina.mp3` | 47 | На стене картина — красота:<br>Лес, река и высота! |
| 27 | РАКЕТА | raketa | `styhi_words/raketa.mp3` | 52 | Ракета — вжух — в небеса,<br>К звёздам — прямо с места! |
| 28 | ЯБЛОКО | yabloko | `styhi_words/yabloko.mp3` | 35 | Яблоко — наливное,<br>Сочное, золотое! |
| 29 | САМОЛЁТ | samolet | `styhi_words/samolet.mp3` | 46 | У-у-у — самолёт летит,<br>Пропеллер весело шумит. |
| 30 | БАБОЧКА | babochka | `styhi_words/babochka.mp3` | 57 | Бабочка порхает — цветам рада,<br>Нарядилась как для парада! |
| 31 | ЛЯГУШКА | lyagushka | `styhi_words/lyagushka.mp3` | 56 | Ква-ква-ква — на болоте лягушка,<br>Ловит комаров на охоте! |
| 32 | ПОДАРОК | podarok | `styhi_words/podarok.mp3` | 50 | Подарок — бантик и бант,<br>Внутри сюрприз для ребят! |
| 33 | ЮЛА | yula | `styhi_words/yula.mp3` | 37 | Юла по полу бежит,<br>Весело она жужжит. |
| 34 | ЕНОТ | enot | `styhi_words/enot.mp3` | 55 | Енот — забавный полоскун:<br>Всё моет в речке, мой дружок! |
| 35 | СОВА | sova | `styhi_words/sova.mp3` | 43 | Сова на суке сидит,<br>Во весь лес она глядит. |
| 36 | ЗАЯЦ | zayaz | `styhi_words/zayaz.mp3` | 49 | Заяц серенький сидит,<br>Морковку с капустой грызёт. |
| 37 | ЧАСЫ | chasy | `styhi_words/chasy.mp3` | 38 | Часы идут: тик-так!<br>Считают время так. |
| 38 | ЖАБА | jaba | `styhi_words/jaba.mp3` | 51 | Жаба квакает в пруду:<br>Ква-ква-ква! Я ждать не могу! |
| 39 | ЮБКА | ybka | `styhi_words/ybka.mp3` | 61 | Юбка — с оборкой, с воланом,<br>Кружусь в ней, как на карнавале! |
| 40 | ЗМЕЯ | zmeya | `styhi_words/zmeya.mp3` | 49 | Змея по песку ползёт,<br>Свой длинный хвостик ведёт. |
| 41 | ЁЛКА | elka | `styhi_words/elka.mp3` | 49 | Ёлка в шарах и огнях,<br>Праздник живёт в её ветвях! |
| 42 | ЩУКА | shuka | `styhi_words/shuka.mp3` | 41 | Щука в речке живёт,<br>На рыбалку нас зовёт. |
| 43 | МЫШКА | mishka | `styhi_words/mishka.mp3` | 48 | Мышка в норку забежала,<br>Крошки там все собирала. |
| 44 | ЖИРАФ | jiraf | `styhi_words/jiraf.mp3` | 48 | Жираф шейкой до небес<br>Достаёт листву с деревьев. |
| 45 | НОСКИ | noski | `styhi_words/noski.mp3` | 50 | Носки — парные братишки:<br>Левый, правый — на ножки! |
| 46 | ОЛЕНЬ | olen | `styhi_words/olen.mp3` | 49 | Олень по лесу шагает,<br>Ветвистые рога расправляет. |
| 47 | ПЕТУХ | petuh | `styhi_words/petuh.mp3` | 45 | Петушок на заре встаёт,<br>Голосисто песню поёт. |
| 48 | ЧАЙНИК | chainik | `styhi_words/chainik.mp3` | 48 | Чайник пыхтит: пых-пых!<br>Чай наливает — на двоих. |
| 49 | ЛИМОН | limon | `styhi_words/limon.mp3` | 47 | Лимон — жёлтый и кислый,<br>Зато в чае — полезный! |
| 50 | ГОЛУБЬ | golub | `styhi_words/golub.mp3` | 45 | Голубь — вестник мира,<br>Летит к окошку быстро. |
| 51 | ИНДЮК | induk | `styhi_words/induk.mp3` | 41 | Индюк важно шагает,<br>Своим хвостом качает. |
| 52 | ЙОГУРТ | yogurt | `styhi_words/yogurt.mp3` | 65 | Йогурт вкусный, сладкий-сладкий,<br>Ложка за ложкой — всё в порядке! |
| 53 | ЙОГА | yoga | `styhi_words/yoga.mp3` | 49 | Йога — тихая зарядка:<br>Потянулись — всё в порядке! |
| 54 | ДЕЛЬФИН | delfin | `styhi_words/delfin.mp3` | 51 | Дельфин в волнах играет,<br>Фонтанчиком нас встречает! |
| 55 | ТРАКТОР | traktor | `styhi_words/traktor.mp3` | 48 | Трактор пашет: др-др-др!<br>В поле нет его быстрей! |
| 56 | ФОНАРЬ | fonar | `styhi_words/fonar.mp3` | 53 | Фонарь зажёгся в вечер,<br>Тёплым светом всех встречает. |
| 57 | ОБЛАКО | oblako | `styhi_words/oblako.mp3` | 45 | Облачко плывёт, плывёт,<br>Дождик скоро прольёт! |
| 58 | ЭСКИМО | eskomo | `styhi_words/eskomo.mp3` | 50 | Эскимо сладкое — в жару,<br>Съешь — и скажешь: «Ура!» |
| 59 | УЛИТКА | ulitka | `styhi_words/ulitka.mp3` | 50 | Улитка — домик на спине,<br>Ползёт неспешно по тропе. |
| 60 | АНАНАС | ananas | `styhi_words/ananas.mp3` | 55 | Ананас — колючий снаружи,<br>Внутри слаще всех, он лучший! |
| 61 | ВИНОГРАД | vinograd | `styhi_words/vinograd.mp3` | 51 | Виноград на ветке висит,<br>Бусинами сладкими блестит. |
| 62 | ВЕРТОЛЁТ | vertolet | `styhi_words/vertolet.mp3` | 51 | Вертолёт: вжж-вжж! — летит,<br>Винтом над полем гудит. |
| 63 | ДЕРЕВО | derevo | `styhi_words/derevo.mp3` | 42 | Дерево растёт в лесу,<br>Даёт тень и красоту. |
| 64 | ГОРИЛЛА | gorrila | `styhi_words/gorrila.mp3` | 46 | Горилла в джунглях живёт,<br>Бананы с веток рвёт. |
| 65 | ИГРУШКА | igrushka | `styhi_words/igrushka.mp3` | 55 | Игрушка — плюшевый мишка,<br>Дружу с ним, как с братишкой! |
| 66 | КОАЛА | koala | `styhi_words/koala.mp3` | 43 | Коала на ветке сидит,<br>Эвкалипт она хрустит. |
| 67 | ЛЕОПАРД | leopard | `styhi_words/leopard.mp3` | 53 | Леопард — в пятнышках, бегом<br>Обгонит ветер с облаком! |
| 68 | НОСОРОГ | nosorog | `styhi_words/nosorog.mp3` | 52 | Носорог большой и сильный,<br>На носу рожок — вооружён! |
| 69 | НОЖНИЦЫ | nojnizi | `styhi_words/nojnizi.mp3` | 49 | Ножницы — два ушка-кольца,<br>Режут бумагу до конца! |
| 70 | ОСЬМИНОГ | osminog | `styhi_words/osminog.mp3` | 51 | Осьминог — восемь ног,<br>По морскому дну — шлёп-шлёп! |
| 71 | ПИНГВИН | pingvin | `styhi_words/pingvin.mp3` | 51 | Пингвин — в чёрном смокинге,<br>Ходит важно на льдине! |
| 72 | ПОМИДОР | pomidor | `styhi_words/pomidor.mp3` | 44 | Помидор — красный бок,<br>В салате он — знаток! |
| 73 | РОМАШКА | romashka | `styhi_words/romashka.mp3` | 57 | Ромашка — белая, как снег,<br>Лепестков — на букет для всех! |
| 74 | УТЁНОК | utenok | `styhi_words/utenok.mp3` | 52 | Утёнок за мамой: кря-кря!<br>Идут купаться — вся семья! |
| 75 | ФЛАМИНГО | flamingo | `styhi_words/flamingo.mp3` | 52 | Фламинго — на одной ноге,<br>Как розовое облако в воде! |
| 76 | ЦЫПЛЁНОК | cyplenok | `styhi_words/cyplenok.mp3` | 49 | Цыплёнок — жёлтый комочек,<br>Пи-пи-пи — и за бочок! |
| 77 | ШАПКА | shapka | `styhi_words/shapka.mp3` | 51 | Шапка тёплая — на голове,<br>Ушки не мёрзнут в холоде! |
| 78 | ЩЁТКА | shetka | `styhi_words/shetka.mp3` | 44 | Щётка чисто подметает,<br>Пыль и мусор убирает. |
| 79 | ЕДИНОРОГ | edinorog | `styhi_words/edinorog.mp3` | 46 | Единорог — как радуга,<br>Мчится через лес и луг! |
| 80 | ЧЕРЕПАХА | cherepaha | `styhi_words/cherepaha.mp3` | 47 | Черепаха не спешит,<br>Свой домик на спине хранит. |
| 81 | ЯЩЕРИЦА | yasherica | `styhi_words/yasherica.mp3` | 55 | Ящерица на солнце грелась,<br>Хвостик сбросила — умчалась! |
| 82 | ДОМ | dom | `styhi_words/dom.mp3` | 44 | Вот стоит уютный дом,<br>Дружно мы живём в нём. |
| 83 | ЕЛЬ | el | `styhi_words/el.mp3` | 48 | Колючая, зелёная ель,<br>Машет веткой: добрый день! |
| 84 | МЯЧ | myach | `styhi_words/myach.mp3` | 49 | Прыг-скок, прыг-скок —<br>Весёлый мячик, мой дружок! |
| 85 | КИТ | kit | `styhi_words/kit.mp3` | 50 | В синем море кит плывёт,<br>Всем малышам привет шлёт. |
| 86 | ЛЕВ | lev | `styhi_words/lev.mp3` | 52 | Лев — могучий царь зверей,<br>Рычит громко всех смелей. |
| 87 | СЛОН | slon | `styhi_words/slon.mp3` | 43 | Слон ушастый, как гора,<br>Хобот тянет с утра. |
| 88 | СЫР | syr | `styhi_words/syr.mp3` | 50 | Сыр с дырочками — объедение,<br>Мышки любят угощение. |
| 89 | ТОРТ | tort | `styhi_words/tort.mp3` | 46 | Свечки на торте зажжём,<br>Песню праздника споём. |

## Slug'и после слов-без-записи (контрольный список)

Все 89 slug'ов брались из фактических ключей `WORD_AUDIO` — они же имена файлов в `bukvi/words/`. Транслит владельца местами неочевиден, поэтому явно отметить (не менять, использовать как есть):

| Слово | Slug в WORD_AUDIO | Замечание |
|---|---|---|
| ЁЖИК | `ejik` | ж→j, ё→e (не «yozhik») |
| ЗАЯЦ | `zayaz` | ц→z — запись владельца (не «zayac») |
| ЮБКА | `ybka` | ю→y |
| НОЖНИЦЫ | `nojnizi` | ж→j (но ч/ц → ch/c) |
| ГОРИЛЛА | `gorrila` | двойная r в файле владельца |
| ЭСКИМО | `eskomo` | э→e, «m» вместо «mо́» |
| УТЁНОК | `utenok` | ё→e |
| ЦЫПЛЁНОК | `cyplenok` | ц→c |
| ЩЁТКА | `shetka` | щ→sh |
| МОРКОВЬ / ЛОЖКА / ЧАШКА | `morkov` / `lozhka` / `chashka` | ь, ж → v/j («ж» в конце -j, в середине -j) |

**Вывод:** slug'и для всех 89 слов уже существуют в `WORD_AUDIO`/`bukvi/words/` — «новых» slug'ей **0**. Проверять после записи ничего не нужно: файл стиха называть ровно как файл слова.

## Как подключить (после записи)

### Шаг 1 — `src/utils/verseAudio.ts` (новый файл, по образцу `syllableAudio.ts` / `rhymeAudio.ts`)
- `VERSE_AUDIO: Record<string, number>` — ключ = слово нижним регистром («ложка»…), значение = `require('../../assets/audio/styhi_words/<slug>.mp3')`, 89 записей.
- `VERSE_DURATIONS_MS: Record<string, number>` — те же ключи, длительности ffprobe (ceil до 50 мс; нужны цепочкам «стих → дальнейшие звуки», как `ACTION_DURATIONS_MS`).
- `getVerseAudio(word): number | null`, `hasVerseAudio(word): boolean` — и, по образцу `getWordDuration`, `getVerseDuration(word): number | null`.

### Шаг 2 — `src/utils/audioEngine.ts` (+1 канал)
- Шестой голосовой канал `verseChannel` по образцу `rhymeChannel`:
  `playVerseAsset(source)` (возвращает `Promise<boolean>`), `stopVerseSources()`, источники — в `activeSources`, чтобы `stopAllSounds`/реклама (`pauseAudio('ad')`)/уход с экрана гасили стих вместе с остальными каналами.

### Шаг 3 — `src/utils/sounds.ts` (+2 функции, по образцу `playRhymeSound`/`stopRhymeSound`)
- `playVerseSound(word): Promise<boolean>` — проверка тумблера «Включить озвучку» («это голос», как остальные записи), `soundEnabledCache` false → `false`;
- `stopVerseSound()` — гасит канал.

### Шаг 4 — `src/app/build-word.tsx` (handleVersePress)
- Заменить `reportMissingVoice('action', \`verse_${word.text}\`)` на:
  ```ts
  void playVerseSound(word.text).then((played) => {
    if (!played) reportMissingVoice('verse', word.text); // kind 'verse' добавить в union у reportMissingVoice
  });
  ```
- В cleanup `useFocusEffect` и в `handleNextWord` / `handleSkip` / `dealWord` — `stopVerseSound()` рядом с остальными stop-каналами (стих не должен доигрывать поверх нового слова).
- Если стих играет с паузами строк — паузу между строками брать из `VERSE_DURATIONS_MS` (не «на глаз»).

## Ограничения

- Не путать папки: **`styhi/`** — стихи на 33 буквы Алфавита (study, `RhymeModal`, конвенция имён там своя: Х=h, Ц=c, Ы=ui, Ь=myagznak, Э=eee). Здесь — `styhi_words/` на 89 слов build-word.
- Не переиспользовать `actions/` — это фразы-действия, не стихи.
- Пока файлов нет — кнопка «🎵 Стих» молчит (уже так после волны A7 2026-11-03), никакого TTS-подмены.
- Не вносить стихи в `verse` новые/менять текст — стихи в `buildWords.ts` уже набраны; этот файл только на запись mp3.

## Связанные документы

- `Audio2.md` — карта записей озвучки (после записи дополнить разделом по стихам `styhi_words/`: список 89 файлов).
- `docs/build-word-audit-2026-11-03.md` — аудит волны, откуда правило «стих → тишина» (A7).

## Итог

- Всего слов: **89** (MAIN 81 + EASY 8)
- Стихов в данных: **89**, пустых/отсутствующих — **0**
- Уникальных стихов: **89** (дублей текста не найдено)
- Новых slug'ей: **0** — все 89 существуют как ключи `WORD_AUDIO` / имена файлов `bukvi/words/`
- Записано: **89 mp3** (`assets/audio/styhi_words/<slug>.mp3`, ffprobe 2026-11-03: **3.15–5.80 с**; все слиглются в `VERSE_DURATIONS_MS`, ceil до 50 мс)
- Подключено (2026-11-03): `src/utils/verseAudio.ts` (новый, 89+89 ключей), `src/utils/audioEngine.ts` (канал `verseChannel` + `playVerseAsset`/`stopVerseSources` + `stopAllSounds`), `src/utils/sounds.ts` (`playVerseSound`/`stopVerseSound`), `src/app/build-word.tsx` (`handleVersePress` + гашение в `dealWord`/`handleSkip`/`handleNextWord`/cleanup; `kind 'verse'` у `reportMissingVoice`), `scripts/check-env.js` (+ счётчик папки), тест `src/utils/verseAudio.test.ts` (89, инварианты).
- Осталось отметить в `Audio2.md` (карта записей озвучки — за владельцем).
