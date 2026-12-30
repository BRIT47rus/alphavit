# Иллюстрации «Буквоши»

## Герои сайта и игр · V5

Из `Characters/Cast/V5/GLB/` в `catroom3d/assets/models/cast/` перенесены Буквоша, Пуша, Бублик, Рыжуля, Лёдик и Умка. Шесть GLB занимают вместе 21 550 572 байта. На площадке посетитель загружает модель выбранного героя по запросу.

| Где используются | Файлы и кадры |
|---|---|
| Карточки друзей и площадка без WebGL | `catroom3d/assets/reader/cast/` — шесть WebP 384×384 и шесть `*-play.webp` по 12×4 кадра 232×232. Строки идут в порядке Hello, Catch, Jump, Joy. |
| Чтение | `catroom3d/assets/reader/` — `frame00.webp`, `book.webp` (36 кадров), `cuddle.webp` (12 кадров). |
| Сайт | `showcase/src/assets/cast/` — поляна, кот с кубиком, взгляд, сон, жесты, подсказки и тематические иллюстрации. В `adventure/` — прогулка и Пуша, в `logogames/trip/wardrobe-*.webp` — сон и пробуждение в гардеробе. |
| Лабиринт | `laberint-game/assets/images/` — `Bukwosha-v5.webp` и `Bublik-v5.webp` (8×10 кадров), `Bukwosha-home-v5.webp` (8×3). |
| Английская азбука и «Рисуйка» | Шесть портретов `en-game/assets/images/mascot/v5-*.webp` и пять в `apps/risuyka/client/src/art/`. Каждый 192×192. |

Настройки поз и света хранятся в `catroom3d/blender/cast-studio.js`. [Команды повторного рендера](catroom3d/README.md#герои-v5) обновляют только выбранные группы при передаче списка.

## Таблицы слогов на сайте, 30.12.2026

Десять миниатюр `showcase/src/assets/pechat/preview/slogi-tablitsa-*.webp` обновлены по листам с заданиями. После сборки каталога их переснимает `node scripts/pechat-previews.mjs --type=slogi` из `showcase/`. Шесть значков разделов рисуются прямо в HTML из `showcase/scripts/button-icons.mjs`.

## Лабиринты, 29.12.2026

Иконка и заставка лежат в `laberint-game/assets/images/`. Для главной, каталога и страницы игры используем `showcase/src/assets/logos/laberint-kitten.png` из `laberint-game/public/maze-touch.png`. Обложка ссылок `showcase/src/assets/og/og-laberint.jpg` совпадает с `laberint-game/public/maze-cover.jpg`. Шесть игровых кадров без баннеров лежат в `showcase/src/assets/screens/laberint/`. [Оригиналы и описание](laberint-game/release/ART.md).

## «Алфавит» в браузере, 29.12.2026

Для «Ъ» добавлен рисунок объявления с котёнком на кнопке (`assets/images/words/obyavlenie.webp`, прозрачный WebP 768×768, 50 КБ). Остальные 27 иллюстраций взяты из наборов слов и логопедии. Соответствия собраны в `src/data/studyVariants.ts`.

## Небо на сайте

В `showcase/src/assets/decor/` лежат месяц с ореолом `sky-moon.svg`, дальние звёзды `sky-stars.svg` и облако `bg-cloud-1.webp`. Месяц и звёзды повторяют рисунок из `src/components/SkyDecor.tsx`. Мерцающие искры рисуются в CSS.

## Словарные слова

На витрине логотип котёнка со словарём находится в `showcase/src/assets/games/slovarnye-slova.webp` (512×512). Шесть скриншотов веб-игры в `showcase/src/assets/screens/slovarnye-slova/` (1200×750) показывают выбор класса, знакомство и четыре задания.

`GradeDeck.tsx` использует игрушки из `assets/images/room-toys/`. В `VocabScene.tsx` холмы, ёлки и цветы нарисованы в SVG, а облака и котята взяты из `assets/images/background/` и `assets/images/mascot-game/`. Для слова игра ищет иллюстрацию через `getBuildWordImage`. Пока она загружается или если её нет, виден котёнок или игрушка. В диктанте до проверки показывается печатная машинка. Новых файлов изображений нет.

## Общая модель и движения

На карте в «Приключениях» Пуша машет лапкой один раз. В `showcase/src/assets/adventure/pusha-wave.webp` 40 кадров, при уменьшенном движении используется исходный `pusha.webp`. Для рендера в архиве версии 4 есть `greeting.py`.

Основная пара — `catroom3d/blender/kitten.blend` и `catroom3d/assets/models/kitten.glb`. В ней смягчены ключи Smile и Cheeks. Из неё собраны анимации чтения, приветствия и объятия в `catroom3d/assets/reader/{book,cuddle,frame00}.webp`, шаг и стойка на карте в `showcase/src/assets/adventure/{walk,idle00}.webp`. Исходные варианты cat_rigged и cat_expressive сохранены отдельно.

## Игровые предметы островов

Скрипт Blender `showcase/scripts/render-workshop.py` создаёт 13 прозрачных WebP 320×320 в `showcase/src/assets/logogames/workshop/`. Это три рыбки (`fish`, `bluefish`, `berryfish`), лодка `boat`, льдинка `ice`, росток `sprout`, солнце `sun`, цветок `flower` и пять положений крышки сундука `box-0…4`. Они используются в заданиях, сказках и наградах.

## «Звезда для Пуши» и поезд на карте

В `showcase/src/assets/logogames/story/` хранятся портрет Буквоши `guide.webp` (320×320, `render-story-cat.py` из `catroom3d/blender/kitten.blend`) и два фона `meadow.webp`, `summit.webp` (1120×600, `render-story-stage.py`). Для анимации поезда в `logogames/trip/` добавлены два слоя `rails.webp` и `express.webp` (420×420, `render-expedition.py -- --motion`). Все генераторы находятся в `showcase/scripts/`. Исходные обложки каталога остались прежними.

## Раскраски букв на витрине

Контуры для поиска хранятся в `showcase/src/data/picture-words.json`. Скрипт `python -B scripts/build-picture-letters.py` из корня проекта собирает их из фигур лабиринтов и дополнительных рисунков. Он также создаёт `podezd.webp`, `syr.webp`, `medved.webp` и их миниатюры в `showcase/src/assets/raskraski/` и подпапке `preview/`. Для запуска нужны Pillow, PyMuPDF и Node.js.

Фигуры с буквами для раскрашивания по цветам описаны в `showcase/scripts/letter-paint.mjs`. Иллюстрации в шапках взяты из `showcase/src/assets/propisi/`.

## Приключения Буквоши

Десять WebP в `showcase/src/assets/adventure/`. На фонах `wide` и `tall` с вариантами `-home` оставлены свободные рельсы. `express` — паровоз, `wing` — взмах крыльев, `idle00` и `walk` — котёнок на привале и в движении. `pusha` — портрет, `photo` — фотография для комнаты и полки.

Пересборка из корня проекта в Blender 5.3 и FFmpeg

```powershell
blender -b --factory-startup --disable-autoexec --python catroom3d/blender/story_map.py -- .expo/bunny-map motion map bunny
blender -b --factory-startup --disable-autoexec catroom3d/blender/kitten.blend --python catroom3d/blender/trail_walk.py -- .expo/bunny-map
foreach ($key in 'wide','wide-home','tall','tall-home','express','idle00','pusha','photo') {
  $quality = if ($key -in 'pusha','photo') { 88 } else { 90 }
  ffmpeg -y -i ".expo/bunny-map/$key.png" -frames:v 1 -c:v libwebp -quality $quality "showcase/src/assets/adventure/$key.webp"
}
ffmpeg -y -i .expo/bunny-map/wing%d.png -vf tile=5x1 -frames:v 1 -c:v libwebp -quality 90 showcase/src/assets/adventure/wing.webp
ffmpeg -y -i .expo/bunny-map/walk%02d.png -vf tile=12x1 -frames:v 1 -c:v libwebp -quality 90 showcase/src/assets/adventure/walk.webp
```

## Трафареты для вырезания

В `showcase/src/assets/trafarety/` лежат 239 миниатюр WebP 256×256 для карточек и поиска. Печатные рисунки векторные. Исходные фигуры из `showcase/src/data/trafarety.mjs` используются и в других заданиях. Отдельные рисунки для вырезания, в том числе зверята, снеговики и олени, создаёт `showcase/scripts/stencil-motifs.mjs`. Три макета листа собирает `showcase/scripts/stencil-art.mjs`.

После изменения геометрии запустите из корня `python showcase/scripts/stencil-cuts.py` с Node.js, NumPy, Pillow и PyMuPDF. Скрипт обновляет миниатюры и замкнутые линии реза в `showcase/src/data/stencil-cuts.json`. Он проверяет, что контур охватывает все детали рисунка. Обычная сборка использует готовые файлы и обходится без Python.

## Прописи на каждую букву и зимняя серия

В `showcase/src/assets/propisi/` лежат 113 прозрачных WebP из Blender. Для каждой буквы файлы `<slug>-0..2.webp` соответствуют трём словам из `showcase/src/data/propisi.mjs`. Ещё 14 иллюстраций нужны для заголовков и зимних заданий. Пересборка из корня проекта — `python -B scripts/render-propisi.py "путь/к/blender.exe"` с Blender 5.3 и Pillow.

Штрихи букв, разлиновка и узоры строятся как SVG в `showcase/scripts/propisi-art.mjs`. В `showcase/src/assets/pechat/preview/` находятся 33 миниатюры `propisi-bukva-*.webp` и 7 миниатюр `propisi-zima-*.webp`.

## Читаем с котёнком

В `catroom3d/assets/reader/cuddle.webp` лежат 12 поз по 288×288 (4×3) для встречи с сердечком и реакции на поглаживание. Вторую половину движения проигрываем в обратном порядке. Рендер из той же сцены Blender с флагом `--cuddle`.

Котёнок 2.5D хранится в `catroom3d/assets/reader/`. `frame00.webp` — первый кадр, `book.webp` — 36 прозрачных кадров по 288×288 (6×6), `bell.webp`, `lens.webp` и `star.webp` — награды по 156×156. Исходная модель `catroom3d/blender/kitten.blend`, сцена и позы в `reading_kitten.py`. Для повторного рендера см. `catroom3d/README.md`.

На `/skazki/moya-kniga/` используются готовые рисунки котёнка, фон тропы и 38 иллюстраций для книжки. Девять пар рисунок/голос из азбуки перечислены в `readingAssets` в `showcase/src/scripts/reading-plan.js`. Сборка берёт их из `assets/images/words/` и `assets/audio/bukvi/words/`. Исходники и голосовые записи не изменялись.

## Наклейки для логопедии и игр с буквами

Карта и коллекции витрины используют 122 прозрачных WebP из `showcase/src/assets/logogames/trip/`. Это 11 островов `port-0…10`, 6 аксессуаров `wear-0…5` и 105 миниатюр `mini-группа-номер` (33 буквы, 20 зверят, 15 динозавров, 12 домиков, 10 ракет и 15 кристаллов). Генератор — `showcase/scripts/render-expedition.py`, существующие острова и фигурки пропускаются. Для спящего котёнка `play/sleep.webp` есть дополнительный запуск `blender --background --factory-startup --python scripts/render-room.py -- --sleep`. Для пробуждения повторно используется запись `assets/audio/actions/myau.mp3`.

Сцены внутри заданий используют `showcase/src/assets/logogames/play/` (72 WebP, около 730 КиБ). В Blender созданы 33 русские буквы `abc-0` … `abc-32` в алфавитном порядке с Ё и 26 игровых предметов и их состояний (360×360). Для изометрической комнаты есть основа `room`, котёнок `kitten` и 11 прозрачных слоёв с наградами (960×824). Камера одинакова для всех слоёв. Порядок наложения задаёт `showcase/scripts/adventure-pages.mjs`.

Для пересборки из `showcase/` запустить Blender в фоновом режиме с `--background --factory-startup --python scripts/render-adventures.py`, затем так же с `scripts/render-room.py`. Оба скрипта берут материалы и освещение из `scripts/render-logogames.py`. Обложки в `og-thumbs/` не перезаписываются.

В `showcase/src/assets/logogames/` находятся 11 прозрачных WebP 720×432. Внутри заданий и в альбоме используются `dz` (планшет с карандашом), `letters` (кубики), `voice` (микрофон), `key` (замок и ключ), `syllables` (слоги СА и ЛАТ), `magic` (шляпа), `circles` (гусеница), `houses` (домики), `first` (лупа), `soft` (кубик и облако), `mosaic` (сердце). Обложки карточек в «Полезном» по-прежнему берутся из `og-thumbs/`.

Модели и рендер создаёт `showcase/scripts/render-logogames.py` в Blender 5.3 с Cycles. Запускать в отдельном фоновом процессе с `--background --factory-startup`, поскольку скрипт очищает стартовую сцену. Для надписей используется системный Arial Black из Windows.

## Лабиринты с буквами для печати

В `showcase/src/assets/labirinty/` лежат 90 пар файлов `bukva-<slug>-<1..3>.webp` и `.svg`. Цветные иллюстрации 1280×1280 отрендерены в Blender, а контурные векторы для раскрашивания построены по той же геометрии. Они заменяют прежний набор 1024×1024. Для каталога обновлены 30 миниатюр `showcase/src/assets/pechat/preview/labirinty-bukva-<slug>.webp`.

Пары слов заданы в `showcase/src/data/letterMazes.mjs`, модели 180 предметов и персонажей — в `scripts/letter_mazes/figures.py`. Пересборка описана в [отчёте о лабиринтах](docs/labirinty-bukvy-2026-12-28.md).

## Декорации и объёмные игровые детали

В `assets/images/playsets/` размещены 53 прозрачных WebP. Базовый набор из 16 картинок включает пять воздушных шаров, две пары состояний домиков, валик и каретку машинки, лупу, книжную полку и три положения дверцы сейфа. Рендеры для каждого состояния используют одинаковую камеру. Буквы и слова рисуются в игре отдельно.

Геометрию, свет и материалы строит `scripts/render-playsets.py`. Для рендера в отдельную пустую папку выполните `blender -b --factory-startup --python scripts/render-playsets.py -- OUTPUT_DIRECTORY`. Затем преобразуйте каждый PNG в одноимённый WebP с прозрачностью, качеством 92 и исходными размерами. Готовые файлы в папке рендера пропускаются.

Ещё семь картинок рендерит `blender -b --factory-startup --python scripts/render-railway.py -- OUTPUT_DIRECTORY` с теми же настройками конвертации. В «Паровозике звуков» используются локомотив с котёнком `express.webp` (512 × 384), вагоны `first.webp`, `middle.webp`, `last.webp` (400 × 320) и рельсы `track.webp` (1216 × 80). В «Тянем дорожку» машинка с котёнком во время поездки и на финише — `racer.webp` и `racer-win.webp` (320 × 288). Все семь файлов вместе занимают около 114 КиБ.

Следующие пять картинок рендерит `blender -b --factory-startup --python scripts/render-puzzle-toys.py -- OUTPUT_DIRECTORY`. Конвертация та же, вместе около 62 КиБ. В «Пропущенной букве» используются клавиша `letter-key.webp` (288 × 288) и гнездо `letter-socket.webp` (196 × 196). В «Ребусах» закрытый и открытый сундучок — `chest.webp` и `chest-open.webp` (352 × 352). В «Мозаике» рамка `puzzle-frame.webp` (768 × 768) лежит под сеткой и пропускает касания.

Ещё семь картинок (66 КиБ) создаёт `blender -b --factory-startup --python scripts/render-letter-arcade.py -- OUTPUT_DIRECTORY`. Укажите абсолютный путь к пустой папке и используйте те же настройки WebP. Для «Змейки» отрисованы яблоки `apple-red.webp` и `apple-gold.webp` (220 × 220), для «Мемори» — рубашки `pair-blue.webp`, `pair-aqua.webp`, `pair-lilac.webp` (288 × 288) и отметка пары `pair-star.webp` (156 × 156). В веб-игре «Собери слово» рамка `syllable-block.webp` (384 × 260) с прозрачным центром используется в лотке, в полёте и в заполненном слоте.

Набор из 18 картинок (121 КиБ) создаёт `blender -b --factory-startup --python scripts/render-toy-band.py -- OUTPUT_DIRECTORY`. Конвертация та же. В «Пианино» у каждого из восьми зверят два состояния `band-<имя>.webp` и `band-<имя>-sing.webp` (172 × 172). В «Шариках» поверх цветной основы лежит `bubble-glass.webp` (224 × 224). В «Три в ряд» для обычной и большой бомбы используется `match-spark.webp` (288 × 288). Звёздочки коллекции и счётчика попаданий берутся из `pair-star.webp`.

## Игрушки для мини-игр

В `assets/images/room-toys/` находятся 36 прозрачных WebP размером 320 × 320. Общий объём около 298 КиБ. Первые 33 модели соответствуют играм, ещё три выдаются за 10, 20 и 33 остановки на пути Буквоши.

Имена файлов совпадают с ключами из `catroom3d/src/post.js`. Сами модели строятся в `catroom3d/src/toymaker.js`. В Expo список статических импортов хранится в `src/data/roomToys.ts`. При добавлении игрушки нужно обновить список и проверку в `src/utils/petRewards.test.ts`.

Для повторного рендера из корня проекта запустите `node scripts/export-toys.mjs OUTPUT_DIR` в Node 24, затем `blender -b --factory-startup --python scripts/render-toys.py -- OUTPUT_DIR` в Blender 5.3. Вместо OUTPUT_DIR укажите один и тот же абсолютный путь к пустой рабочей папке. Собранные PNG конвертируйте в WebP с прозрачностью и качеством 91, сохранив имена файлов.

## Найди котика

- В `assets/images/cats/` хранятся фоновые иллюстрации. Исходные кухня и город имеют размер 1200×896. Новые `{circus,books,sea,greenhouse,forest,attic,farm,harbor,market}-bg.webp` имеют размер 1448×1086. Сжатие WebP с качеством 91.
- В `assets/images/cats/kitten-{apricot,mist,snow,cocoa}.png` находятся четыре прозрачные фигурки 384×384. Для повторного рендера в Blender 5.3 нужно вызвать `blender -b --factory-startup --python scripts/render-find-cats.py -- ABSOLUTE_OUTPUT_DIR`, указав полный путь к каталогу назначения.
- Обложка в меню — `assets/images/logos/find-cats.webp`. Разметка оригиналов и озвученные слова хранятся в `src/data/hideouts.ts`. При замене фона нужно сверить координаты укрытий и кромки переднего плана в обоих режимах сложности.
- В комнате котёнка игрушку «Прятки в коробке» строит Three.js в `catroom3d/src/toymaker.js`.
