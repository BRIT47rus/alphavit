# Иллюстрации «Буквоши»

## Раскраски букв на витрине

Контуры для поиска хранятся в `showcase/src/data/picture-words.json`. Скрипт `python -B scripts/build-picture-letters.py` из корня проекта собирает их из фигур лабиринтов и дополнительных рисунков. Он также создаёт `podezd.webp`, `syr.webp`, `medved.webp` и их миниатюры в `showcase/src/assets/raskraski/` и подпапке `preview/`. Для запуска нужны Pillow, PyMuPDF и Node.js.

Фигуры с буквами для раскрашивания по цветам описаны в `showcase/scripts/letter-paint.mjs`. Иллюстрации в шапках взяты из `showcase/src/assets/propisi/`.

## Трафареты для вырезания

В `showcase/src/assets/trafarety/` лежат 239 миниатюр WebP 256×256 для карточек и поиска. Печатные рисунки векторные. Исходные фигуры из `showcase/src/data/trafarety.mjs` используются и в других заданиях. Отдельные рисунки для вырезания, в том числе зверята, снеговики и олени, создаёт `showcase/scripts/stencil-motifs.mjs`. Три макета листа собирает `showcase/scripts/stencil-art.mjs`.

После изменения геометрии запустите из корня `python showcase/scripts/stencil-cuts.py` с Node.js, NumPy, Pillow и PyMuPDF. Скрипт обновляет миниатюры и замкнутые линии реза в `showcase/src/data/stencil-cuts.json`. Он проверяет, что контур охватывает все детали рисунка. Обычная сборка использует готовые файлы и обходится без Python.

## Прописи на каждую букву и зимняя серия

В `showcase/src/assets/propisi/` лежат 113 прозрачных WebP из Blender. Для каждой буквы файлы `<slug>-0..2.webp` соответствуют трём словам из `showcase/src/data/propisi.mjs`. Ещё 14 иллюстраций нужны для заголовков и зимних заданий. Пересборка из корня проекта — `python -B scripts/render-propisi.py "путь/к/blender.exe"` с Blender 5.3 и Pillow.

Штрихи букв, разлиновка и узоры строятся как SVG в `showcase/scripts/propisi-art.mjs`. В `showcase/src/assets/pechat/preview/` находятся 33 миниатюры `propisi-bukva-*.webp` и 7 миниатюр `propisi-zima-*.webp`.

## Лабиринты с буквами для печати

В `showcase/src/assets/labirinty/` лежат 90 пар файлов `bukva-<slug>-<1..3>.webp` и `.svg`. Цветные иллюстрации 1280×1280 отрендерены в Blender, а контурные векторы для раскрашивания построены по той же геометрии. Они заменяют прежний набор 1024×1024. Для каталога обновлены 30 миниатюр `showcase/src/assets/pechat/preview/labirinty-bukva-<slug>.webp`.

Пары слов заданы в `showcase/src/data/letterMazes.mjs`, модели 180 предметов и персонажей — в `scripts/letter_mazes/figures.py`. Пересборка описана в [отчёте о лабиринтах](docs/labirinty-bukvy-2026-12-28.md).

## Декорации и объёмные игровые детали

В `assets/images/playsets/` размещены 16 прозрачных WebP. Есть пять воздушных шаров, две пары состояний домиков, валик и каретка машинки, лупа, книжная полка и три положения дверцы сейфа. Рендеры для каждого состояния используют одинаковую камеру. Буквы и слова рисуются в игре отдельно.

Геометрию, свет и материалы строит `scripts/render-playsets.py`. Для рендера в отдельную пустую папку выполните `blender -b --factory-startup --python scripts/render-playsets.py -- OUTPUT_DIRECTORY`. Затем преобразуйте каждый PNG в одноимённый WebP с прозрачностью, качеством 92 и исходными размерами. Готовые файлы в папке рендера пропускаются.

## Игрушки для мини-игр

В `assets/images/room-toys/` находятся 36 прозрачных WebP размером 320 × 320. Общий объём около 298 КиБ. Первые 33 модели соответствуют играм, ещё три выдаются за 10, 20 и 33 остановки на пути Буквоши.

Имена файлов совпадают с ключами из `catroom3d/src/post.js`. Сами модели строятся в `catroom3d/src/toymaker.js`. В Expo список статических импортов хранится в `src/data/roomToys.ts`. При добавлении игрушки нужно обновить список и проверку в `src/utils/petRewards.test.ts`.

Для повторного рендера из корня проекта запустите `node scripts/export-toys.mjs OUTPUT_DIR` в Node 24, затем `blender -b --factory-startup --python scripts/render-toys.py -- OUTPUT_DIR` в Blender 5.3. Вместо OUTPUT_DIR укажите один и тот же абсолютный путь к пустой рабочей папке. Собранные PNG конвертируйте в WebP с прозрачностью и качеством 91, сохранив имена файлов.

## Найди котика

- В `assets/images/cats/` хранятся фоновые иллюстрации. Исходные кухня и город имеют размер 1200×896. Новые `{circus,books,sea,greenhouse,forest,attic,farm,harbor,market}-bg.webp` имеют размер 1448×1086. Сжатие WebP с качеством 91.
- В `assets/images/cats/kitten-{apricot,mist,snow,cocoa}.png` находятся четыре прозрачные фигурки 384×384. Для повторного рендера в Blender 5.3 нужно вызвать `blender -b --factory-startup --python scripts/render-find-cats.py -- ABSOLUTE_OUTPUT_DIR`, указав полный путь к каталогу назначения.
- Обложка в меню — `assets/images/logos/find-cats.webp`. Разметка оригиналов и озвученные слова хранятся в `src/data/hideouts.ts`. При замене фона нужно сверить координаты укрытий и кромки переднего плана в обоих режимах сложности.
- В комнате котёнка игрушку «Прятки в коробке» строит Three.js в `catroom3d/src/toymaker.js`.
