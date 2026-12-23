# Витрина: картинки в статьях, сказках и печатных листах — 2026-12-23

Волна по сайту `showcase/`: применили уже готовые картинки (обложки OG, раскраски, слова, иллюстрации сказок) и сгенерировали недостающие — сюжетные сцены для сказок и чёрно-белые «штампы» для печатных заданий.

## Что вставлено

### Сказки — иллюстрация в середине текста

- **36 длинных сказок** (полные версии, где ≥25 абзацев или ≥5000 знаков): сгенерированы новые сюжетные сцены `showcase/src/assets/skazki/scena-<slug>.webp` (1200×800, WebP, Cloud.ru `google/gemini-3.1-flash-lite-image`). Каждая сцена показывает ключевое действие сказки (Иван с пером Жар-птицы, Емеля со щукой, Алёнушка с козлёнком, три поросёнка строят домик и т.д.).
- Картинка вставляется `tellText` в `showcase/scripts/skazki-pages.mjs` посередине текста (`<figure class="tale-ill tale-ill--mid">`), alt — короткое описание действия (`TALE_SCENE_ALT`).
- **6 сказок «по слогам»** (`/skazki/po-slogam/<slug>/`): в середину текста поставлены уже готовые иллюстрации `skazki/<slug>.webp` (они не дублируют обложку `og-<slug>.webp` наверху).
- **2 страницы «Сказок с дорогами»**: добавлена готовая картинка `skazki-dorogami-hero.webp` (раньше не было ни одной).
- 10 коротких сказок (≤14 абзацев) остались без средней картинки — у них короткий текст и обложка сверху.

### Статьи «Полезного» — готовые обложки как иллюстрации

- Для 29 статей `/poleznoe/<slug>/`, у которых в теле не было ни одной картинки, билд теперь ставит готовую `og-обложку` `/img/og/og-<slug>.jpg` (или `.webp`) после тулбара/оглавления: правила, обводка букв, левши, адаптация к школе, трафареты всех сезонов, ребусы, графические диктанты, дни недели, часы, артикуляционная гимнастика, постановка звука Р и др.
- Исключение для `trafarety-zhivotnye`: своей OG-картинки нет, взята `og-trafarety.jpg` (алиас в `OG_ILL_ALIAS`).
- Статьи, где уже были скриншоты игр или `poleznoe/*.webp`, не дублировались.
- Страницы `/vozrast/` (хаб + 3 возраста) получили готовые `og-vozrast.jpg`, `og-3-4-goda.jpg`, `og-5-6-let.jpg`, `og-6-7-let.jpg`.

### Печатные задания — картинки-штампы «как печать»

Сгенерировано **14 чёрно-белых растровых штампов** 1024×1024 (`showcase/src/assets/pechat/stamps/`): толстые чёрные контуры на белом фоне, без цвета, без текста — можно печатать и раскрашивать.

- `stamp-obvodka-bukv` — котёнок и обводка буквы А по пунктиру.
- `stamp-vesyolyy-labirint` — котёнок и весёлый лабиринт к звёздочке.
- `stamp-raskraska-trafarety` — ножницы, лист и бумажные фигурки.
- 11 сезонных: `stamp-trafarety-ng`, `-feb`, `-mart`, `-masl`, `-kosm`, `-pash`, `-may9`, `-bday`, `-sept`, `-autumn`, `-animals`.

Куда вставлены:

- хабы `/pechat/propisi/`, `/pechat/labirinty/`, `/pechat/trafarety/` — картинка-штамп под hero с подписью;
- 11 статей `/poleznoe/trafarety-*/` — сезонный штамп в середину статьи (`MID_STAMPS` в `showcase/scripts/build.mjs`);
- статьи `/poleznoe/kak-nauchit-pisat-pechatnye-bukvy/`, `/poleznoe/kak-vybrat-pervuyu-propis/`, `/poleznoe/propisi-dlya-levshej/` — `stamp-obvodka-bukv` в середину статьи.

### Волна 2: штампы для категорий «Рисование», «Вырезание», «Обводка», «Логопедия», «Обучение букв»

Сгенерировано ещё **25 чёрно-белых штампов** (всего в `showcase/src/assets/pechat/stamps/` теперь **39** файлов). Для буквенных заданий добавлен флаг `--stamp-text` в `scripts/generate-image.mjs` (разрешает крупные буквы/цифры по заданию, без лишних подписей).

| Категория | Новые штампы | Куда поставлены |
|---|---|---|
| **Рисование** | `stamp-risovanie-poetapno`, `stamp-applikatsii` | хабы `/pechat/poetapno/`; статьи `/poleznoe/kak-narisovat-poetapno/`, `/poleznoe/applikatsii-iz-bumagi/` |
| **Вырезание** | `stamp-pazly-slova`, `stamp-knizhka-malyshka`, `stamp-hodilka`, `stamp-kvest-klad` | хабы `/pechat/pazly-slova/`, `/pechat/knizhki/`, `/pechat/hodilki/`, `/pechat/kvest-naydi-klad/` |
| **Обводка** | `stamp-cifry-obvodka`, `stamp-obvodka-bukv-paket`, `stamp-propisi-imya`, `stamp-english-abc`, `stamp-diktant-kletki`, `stamp-golovolomki` | хабы `/pechat/propisi-cifr/`, `/pechat/paket-po-bukvam/`, `/pechat/propisi-po-imeni/`, `/pechat/english/`, `/pechat/diktanty/`, `/pechat/golovolomki/`; статьи `/poleznoe/graficheskie-diktanty/`, `/poleznoe/rebusy-dlya-detey/`, `/poleznoe/anglijskie-kartochki/` |
| **Логопедия с заданиями** | `stamp-logopediya-mirror`, `stamp-postanovka-r`, `stamp-logopediya-bukvy`, `stamp-kruzhochki`, `stamp-logopediya-kartochki`, `stamp-pervyj-zvuk` | хабы `/pechat/logopediya/`, `/pechat/logopediya/bukvy/`, `/pechat/kruzhochki/`, `/pechat/avtomatizatsiya-zvukov/`, `/pechat/pervyj-zvuk/`, `/pechat/tverdye-i-myagkie/`, `/pechat/glasnye-i-soglasnye/`; статьи `/poleznoe/artikulyacionnaya-gimnastika/`, `/poleznoe/postanovka-zvuka-r/` |
| **Обучение букв** | `stamp-parol`, `stamp-volshebnaya-bukva`, `stamp-mozaika`, `stamp-slogi`, `stamp-teksty`, `stamp-moya-azbuka`, `stamp-diplomy` | хабы `/pechat/parol-iz-slogov/`, `/pechat/parol-iz-pervyh-bukv/`, `/pechat/volshebnaya-bukva/`, `/pechat/volshebnaya-mozaika/`, `/pechat/slogi/`, `/pechat/teksty/`, `/pechat/moya-azbuka/`, `/pechat/diplomy/` |

Штампы на хабах ставятся билдом через `HUB_STAMPS` сразу под hero-панель (с подписью «Картинка-штамп для печати: распечатайте лист А4…»), в статьях — через `MID_STAMPS` в середину статьи.

### Волна 3: те же категории — новые задания и другая стилистика

Сгенерировано ещё **24 штампа** (всего в `showcase/src/assets/pechat/stamps/` теперь **63** файла). В `scripts/generate-image.mjs` добавлен флаг `--stamp-style`: `bold` (по умолчанию), `cute` (каваи с большими глазами), `book` (книжка-раскраска с деталями), `doodle` (живой скетч от руки), `minimal` (минималистичные геометричные формы), `worksheet` (школьный рабочий лист). Все варианты остаются чёрно-белыми контурами на белом фоне для печати А4.

| Категория | Новые задания (стиль) |
|---|---|
| **Рисование** | `stamp-risovanie-domik-poetapno` (minimal) — поэтапно домик; `stamp-risovanie-uzory` (worksheet) — строки узоров для обводки; `stamp-raskraska-babochka-simmetriya` (book) — дорисуй вторую половину бабочки по клеткам; `stamp-risovanie-ladoshka` (doodle) — из ладошки осьминог |
| **Вырезание** | `stamp-vyrezanie-girlyanda` (cute) — гирлянда флажков и снежинок; `stamp-vyrezanie-maska` (book) — маска зайчика; `stamp-vyrezanie-kubik` (worksheet) — развёртка кубика с картинками |
| **Обводка** | `stamp-obvodka-dorozhki` (minimal) — волнистая, зигзаг и спираль-дорожки; `stamp-obvodka-figury` (worksheet) — круг, квадрат, треугольник, овал; `stamp-obvodka-cifry-456` (cute) — цифры 4, 5, 6; `stamp-obvodka-bukvy-mak` (book) — буквы М, А, К; `stamp-shtrihovka-frukty` (doodle) — штриховка яблока и груши; `stamp-labirint-zayac-morkov` (minimal) — простой лабиринт к морковке |
| **Логопедия с заданиями** | `stamp-logopediya-dyhanie` (cute) — дыхательная гимнастика; `stamp-logopediya-chistogovorki` (book) — чистоговорки с хлопками; `stamp-logopediya-pary` (worksheet) — пары «большой — маленький», «один — много»; `stamp-logopediya-artikulyaciya-2` (minimal) — 4 упражнения-значка; `stamp-logopediya-labyrinth-r` (doodle) — лабиринт со звуком Р; `stamp-logopediya-kartochki-sh` (cute) — карточки со звуком Ш |
| **Обучение букв** | `stamp-bukvy-najdi-a` (worksheet) — найди и обведи букву А; `stamp-bukvy-domiki` (minimal) — рассели буквы по домикам; `stamp-bukvy-lestenka` (worksheet) — лесенка К, КО, КОТ, КОТИК; `stamp-bukvy-raskraska-a` (book) — раскрась буквы; `stamp-bukvy-soedini-zvuk` (cute) — соедини картинки с первой буквой |

Куда добавлены: хабы теперь показывают галерею из 1–4 штампов (`HUB_STAMPS` — массив, обёртка `.pechat-stamps`): `/pechat/propisi/` (обводка букв + узоры + МАК), `/pechat/labirinty/` (+ лабиринт к морковке), `/pechat/trafarety/` (+ гирлянда и маска), `/pechat/poetapno/` (+ домик и ладошка), `/raskraski/` (симметрия бабочки), `/pechat/knizhki/` (+ кубик), `/pechat/labirint-svoe-slovo/` (лабиринт), `/pechat/propisi-cifr/` (+ цифры 4–6), `/pechat/paket-po-bukvam/` (+ штриховка), `/pechat/propisi-po-imeni/` (+ дорожки), `/pechat/logopediya/` (+ дыхание, чистоговорки, пары), `/pechat/logopediya/bukvy/` (+ найди букву А), `/pechat/avtomatizatsiya-zvukov/` (+ лабиринт Р и карточки Ш), `/pechat/pervyj-zvuk/` (+ соедини с буквой), `/pechat/glasnye-i-soglasnye/` (домики), `/pechat/parol-iz-pervyh-bukv/` (+ соедини), `/pechat/piramidki-slov/` (лесенка), `/pechat/volshebnaya-mozaika/` (+ раскрась буквы). В статьях `/poleznoe/kak-narisovat-poetapno/` и `/poleznoe/artikulyacionnaya-gimnastika/` серединные штампы заменены на новые (`stamp-risovanie-domik-poetapno`, `stamp-logopediya-artikulyaciya-2`).

### Волна 4: ещё по 5 штампов на каждую категорию

Сгенерировано ещё **25 штампов** (всего в `showcase/src/assets/pechat/stamps/` теперь **88** файлов), по 5 новых заданий на каждую из пяти категорий; в работе задействованы все 6 стилей (`cute` 5, `worksheet` 5, `minimal` 5, `book` 5, `doodle` 4, `bold` 1).

| Категория | Новые задания |
|---|---|
| **Рисование** | `stamp-risovanie-raketa-poetapno` — поэтапно ракета; `stamp-risovanie-raskraska-po-cifram` — раскрась рыбку по цифрам 1, 2, 3; `stamp-risovanie-kopi-po-kletkam` — скопируй грибок по клеткам; `stamp-risovanie-dorisuy-kartinku` — дорисуй ежу иголки, солнышку лучи, черепахе панцирь; `stamp-risovanie-ornament` — продолжи орнамент |
| **Вырезание** | `stamp-vyrezanie-domik` — развёртка домика; `stamp-vyrezanie-rybka` — рыбки-подвески; `stamp-vyrezanie-otkrytka` — открытка с цветком; `stamp-vyrezanie-korona` — корона; `stamp-vyrezanie-ptichka` — бумажная птичка |
| **Обводка** | `stamp-obvodka-linii-2` — первые линии: палочки, крючки, галочки; `stamp-obvodka-cifry-78910` — цифры 7, 8, 9, 10; `stamp-obvodka-bukvy-soue` — буквы С, О, Э, У; `stamp-obvodka-figury-2` — звезда, сердечко, облако, рыбка; `stamp-obvodka-slogi` — слоги МА, МО, МУ, МЫ |
| **Логопедия с заданиями** | `stamp-logopediya-zvuk-s` — карточки со звуком С; `stamp-logopediya-zvuk-l` — карточки со звуком Л; `stamp-logopediya-dyhanie-2` — «подуй на кораблик»; `stamp-logopediya-palchikovaya-gimnastika` — зайчик, собачка, домик, кошка; `stamp-logopediya-chego-ne-hvataet` — «чего не хватает?» |
| **Обучение букв** | `stamp-bukvy-najdi-pary` — найди пару заглавной и строчной букве; `stamp-bukvy-sostav-slovo` — составь слово КОТ; `stamp-bukvy-slogi-hlopki` — раздели слово на слоги; `stamp-bukvy-labirint-bukva` — буквенный лабиринт с А; `stamp-bukvy-slova-po-slogam` — читаем МА-МА, ПА-ПА, ЛУ-НА |

Галереи на хабах расширены: `/pechat/propisi/` — 6 штампов, `/pechat/poetapno/` — 6, `/pechat/logopediya/` — 7, `/pechat/logopediya/bukvy/` — 6, `/pechat/trafarety/` — 5, `/pechat/knizhki/` — 5, `/pechat/avtomatizatsiya-zvukov/` — 5; остальные — от 2 до 4.

### Волна 5: ещё по 10 штампов на каждую категорию + печать и баннер

Сгенерировано ещё **50 штампов** (всего в `showcase/src/assets/pechat/stamps/` теперь **138** файлов) — по 10 новых заданий на каждую из пяти категорий, с разными картинками и стилями (в этой волне снова задействованы `cute`, `worksheet`, `minimal`, `book`, `doodle`, `bold`).

- **Рисование:** поэтапно кораблик; нарисуй цветы по образцу; дорисуй дождик; круглая мандала; животные из кружков; домик из геометрических фигур; обведи снежинку по точкам; этапы роста цветка; раскрась радугу; распиши варежку.
- **Вырезание:** шаблон снежинки; звезда-подвеска; рамка для рисунка; бумажная машинка; бабочка; вертушка-ветрячок; подарочный пакет; бумажный самолётик; осенние листья; коробочка-сундучок.
- **Обводка:** счёт до 5; ломаные линии; спираль-улитка; буквы Ж, Ш, Щ; буквы Р, Л, Н; слоги ПА, ПО, ПУ, ПЫ; узоры по клеткам; буквы Я, Ю, Ё; плоские фигуры; штриховка фигур.
- **Логопедия:** карточки звуков Р, Ж, З, Ч; чистоговорки с кружками; слоговой паровозик; «подуй на снежинку»; артикуляционная гимнастика (часики, качели, лошадка, грибок); «кто что делает»; предлоги с котёнком.
- **Обучение букв:** буквенная гирлянда; раскрась букву Б; буква А потерялась; составь предложение «Кошка пьёт молоко»; твёрдый или мягкий; найди буквы Ж; буквенное домино; слова в клеточках; страница азбуки с Б; сложи слова из слогов.

**Кнопка печати под каждым штампом (2026-12-23):** под каждой картинкой-штампом (на хабах и в статьях) добавлена кнопка «🖨 Распечатать» (`data-stamp-print`). Скрипт `showcase/src/scripts/stamp-print.js` открывает окно с листом А4 в стиле остальных печатных листов «Буквоши»: шапка с логотипом, надпись «Буквоша» и тег «Картинка-штамп для печати», под шапкой — мелкий заголовок задания (0.68em, чтобы влезал под верхнюю полосу), сама картинка занимает максимально возможное место листа, внизу — подпись `bukwosha.ru`; автоматически вызывается окно печати, в окне есть кнопка «Распечатать / сохранить PDF» и «Закрыть». CSS печати — общий из `pechat.css` (`@media print` печатает только `.sheet-wrap`).

**Дополнительный горизонтальный баннер РСЯ:** на всех хабах с галереей штампов между hero-заголовком и карточками теперь стоит баннер `R-A-20510314-1` с уникальным `renderTo="yandex_rtb_R-A-20510314-1-stamp-top"` (на страницах с длинным текстом число средних баннеров уменьшено на 1, чтобы не превышать лимит 6; на `/pechat/trafarety/` — ровно 6 зон).

### Уже готовые картинки вместо эмодзи на витрине

- **`/bukva/<slug>/` (33 страницы):** под hero добавлена картинка-ассоциация: 30 контурных `raskraski/<id>.webp` и для Ъ/Ы/Ь — готовые цветные `words/podezd.webp`, `words/syr.webp`, `words/medved.webp`.
- **Прописи:** листы Ъ/Ы/Ь теперь показывают `words/podezd.webp`, `words/syr.webp`, `words/medved.webp` вместо эмодзи (поле `art` в `PROPISI`).
- **Карточки слов для печати** (`/pechat/slogi/kartochki-*`, `/pechat/23-fevralya/kartochki/`, `/pechat/8-marta/kartochki/`): 16 карточек «3–4 буквы», 12 карточек «2 слога», 9 карточек «3 слога» и 16 праздничных карточек переведены на WebP из `showcase/src/assets/words/` (50 файлов; 48 скопированы из уже готовых ассетов игры/витрины, 8 догенерированы: `luk`, `zhuk`, `tsyplenok`, `papa`, `ded`, `babushka`, `serdce`, `medal`).
- **Прописи цифр `/pechat/propisi-cifr/cifra-1..10/`:** ряды «сколько предметов» показывают картинки (`words/solnce`, `kot`, `medved`, `yabloko`, `ryba`, `tsvetok`, `tsyplenok`, `zvezda`, `vishnya`, `shariki`) вместо повторяющихся эмодзи; в CSS `.count-pic`.

## Файлы кода

- `scripts/generate-image.mjs`: добавлены флаги `--stamp` (чёрно-белая раскраска на белом фоне) и `--w`/`--h` (неквадратный итоговый WebP); `scripts/cloudru-post.py` — таймаут 90 с.
- `showcase/scripts/skazki-pages.mjs`: `taleMidIll`, `TALE_SCENE_ALT`, вставка в `tellText`/`tellSyllText`.
- `showcase/scripts/build.mjs`: OG-иллюстрация в теле статей, `MID_STAMPS`/`STAMP_ALT`, готовые картинки для `/vozrast/` и «Сказок с дорогами».
- `showcase/scripts/bukva-pages.mjs`: блок `.bukva-ill`.
- `showcase/scripts/pechat-pages.mjs`, `sezony-pages.mjs`, `cifry-pages.mjs`, `trafarety-pages.mjs`: картинки в листах и хабах.
- `showcase/src/data/pechat.mjs`, `sezony.mjs`, `cifry.mjs`: поля `img`/`art`.
- `showcase/src/styles/main.css`, `pechat.css`: `.pechat-ill`, `.tale-ill--mid`, `.bukva-ill`, `.pcard__pic`, `.sylrow__pic`, `.count-pic`.

## Проверки

- `cd showcase && node scripts/build.mjs` — «Собрано… Проверки: OK» после всех правок.
- Все 36 сцен — 1200×800 `yuv420p`; 138 штампов — 1024×1024; новые слова — 1024×1024; лишних `.tmp`/тестовых файлов нет.
- Сцены и штампы проверены визуально контактными листами (36 + 14 + 25 + 24 + 25 + 50), новые слова — листом 56 файлов; после визуальной проверки перегенерированы `stamp-applikatsii`, `stamp-kvest-klad`, `stamp-obvodka-cifry-456`, `stamp-vyrezanie-ptichka`, `stamp-obvodka-linii-2`, `stamp-risovanie-raskraska-po-cifram`.
- В собранном `dist`: 42 страницы сказок с `tale-ill--mid` (36 полных + 6 по слогам), 52 страницы `/bukva/*` с картинкой, карточки/цифры/прописи с WebP, 29 статей с OG-иллюстрацией, все 138 штампов на месте; хабы печатных категорий показывают галереи из 1–15 штампов (28 маршрутов в `HUB_STAMPS`), плюс 14 статей — штамп в середину.
- Кнопки `data-stamp-print` и подключение `/js/stamp-print.js` проверены на собранных страницах (в т.ч. 12 кнопок на `/pechat/propisi/`, 13 на `/pechat/logopediya/`, 15 на `/pechat/logopediya/bukvy/`); состав SEO-проверок сборки: 908 страниц, **0 ошибок и 0 предупреждений**, sitemap 908 URL, title/description в допуске, canonical/OG/Twitter/JSON-LD/H1 на месте, у всех штампов непустой alt.
- `showcase/scripts/check-pages.mjs` — OK; баннер `stamp-top` стоит между hero и галереей на всех хабах со штампами (`/pechat/trafarety/` — 6 зон, лимит соблюдён).

## Что осталось

- Служебные и декоративные эмодзи витрины (иконки, реакции, конфетти, декор) и словарные слова не трогались.
- Контентные эмодзи в `letterFacts.mjs` (факты «Почемучки»), `novogodnie.mjs` (адвент), `volshebnaya-bukva.mjs` (`resultEmoji`), `PROPISI_DECO` пока остались — это возможная следующая волна.
- 10 коротких сказок без средней иллюстрации (текст короткий, обложка сверху есть).
