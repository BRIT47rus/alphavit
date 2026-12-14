# Арт для «Найди кота!» — пак промптов

Промпты на английском (генераторы понимают его лучше), комментарии по-русски.
Цель — стиль-анкер + фон сцены + спрайты котов на однотонном фоне (для вырезки).

## Правила пачки (важно)

1. **Вся пачка — в одном сервисе и одной модели.** Иначе стили разъедутся и спрайты
   не «лягут» на фон.
2. **Порядок:** сначала якорь стиля (№1). Дальше каждую генерацию делаем с якорем
   как референсом стиля (attach / image prompt / `--sref` в Midjourney).
3. Форматы:
   - якорь и спрайты — **квадрат**, минимум 1024×1024, PNG;
   - фон — **4:3 landscape** (2048×1536 или ближайшее больше), затем конверт в WebP.
4. Нигде не должно быть: текста, подписей, водяных знаков, рамок.
5. Спрайты: фон строго однотонный светлый, без тени под котом, без линии пола —
   «sticker style». Это условие вырезки.

---

## №1. Якорь стиля (генерировать первым)

```
Master style reference for a children's picture-book game.
Flat soft gouache painting: warm pastel palette (cream, honey, sage green,
dusty pink), gentle rounded shapes, slightly textured paper feel,
cozy detail-rich household objects (furniture, plants, crockery, fabrics),
soft warm lighting, subtle soft outlines.
A few cozy objects arranged simply, so the STYLE is the focus.
No characters, no animals, no people, no text, no watermark.
```

- Если сервис умеет seeds — запиши seed якоря, используй для остальных.
- Хороший якорь = «хочу, чтобы ВСЁ в игре выглядело так». Перегенерируй, пока
  не понравится, — это самая важная картинка пачки.

## №2. Фон сцены «Кухня» (с якорем как референсом)

```
Wide cozy children's picture-book kitchen interior, flat soft gouache style
(matching the attached reference exactly).
Warm pastel colors, soft warm daylight from a window on the left.
Rich in detail and hiding places, top-down slightly elevated view so floors
and furniture tops are visible:
window seat with curtains and flower pots, wooden shelf with jars,
big wicker basket full of yarn balls, table with a long tablecloth,
chair, boots by the door, pet food bowls, watering can, coat rack.
Empty floor spaces and furniture tops are intentionally uncluttered
(placeholders for characters added later).
Absolutely NO cats, NO animals, NO people, NO text, no watermark.
```

- Сгенерируй 3–4 варианта, выбери самый «плотный» по деталям, но без каши.
- Ключевое требование: **кот не рисуется в фон** (коты — отдельные спрайты).

## №3. Фоны сцен 2–3 (потом, не для MVP)

Сцена «Двор/сарай»:

```
Wide cozy children's picture-book backyard with a small wooden shed,
flat soft gouache style matching the attached reference exactly.
Hiding places everywhere: stack of hay, wheelbarrow, rain boots, fence with
boards missing, flowerbed, old tire, doghouse (empty), firewood pile, laundry line.
NO animals, NO people, NO text.
```

Сцена «Ночная комната» (для твиста «фонарик», тёмная версия):

```
Wide cozy children's picture-book living room at night, dim moonlight,
flat soft gouache style matching the attached reference exactly.
Furniture silhouettes readable but scene overall dark and moody:
sofa, bookshelf, fireplace, armchair, potted palm, toy chest.
NO animals, NO people, NO text.
```

---

## Спрайты котов (MVP: 6 штук)

Все — с якорем как референсом. Общий хвост у каждого промпта:

> ...flat gouache children's book illustration style matching the attached
> reference exactly. Centered, fully visible, simple solid pure white
> background, sticker style, NO shadow, NO ground line, NO background objects,
> no text.

### cat-sit-ginger — «не спрятался» (easy)

```
One small ginger tabby kitten sitting facing the viewer, happy closed eyes,
slightly raised front paw as if waving, fluffy tail curled around the paws.
Flat gouache children's book illustration style matching the attached
reference exactly. Centered, fully visible, simple solid pure white
background, sticker style, no shadow, no ground line, no background objects,
no text.
```

### cat-sit-grey — на виду у окна (easy)

```
One small grey kitten sitting in profile facing left, looking up curiously,
tail up in a question-mark curve. Flat gouache children's book illustration
style matching the attached reference exactly. Centered, fully visible,
simple solid pure white background, sticker style, no shadow, no ground line,
no background objects, no text.
```

### cat-peek-basket — из корзины (medium; корзина ВНУТРИ спрайта)

```
A small smoky-grey cat peeking halfway out of a big wicker basket:
only head, chest and two front paws visible above the basket rim,
wide curious eyes. Flat gouache children's book illustration style matching
the attached reference exactly. Centered, fully visible, simple solid pure
white background, sticker style, no shadow, no ground line, no background
objects, no text.
```

### cat-peek-pot — из-за цветочного горшка (medium; горшок ВНУТРИ спрайта)

```
A small white cat with one black ear patch hiding behind a terracotta
flower pot, peeking sideways: only the front half of the face and one paw
visible at the edge of the pot. Flat gouache children's book illustration
style matching the attached reference exactly. Centered, fully visible,
simple solid pure white background, sticker style, no shadow, no ground
line, no background objects, no text.
```

### cat-tail — хвост из-за угла (hard; угол шторы ВНУТРИ спрайта)

```
Only a fluffy ginger cat tail with a white tip sticking out from behind
the corner of a hanging cream curtain, nothing else of the cat visible.
Flat gouache children's book illustration style matching the attached
reference exactly. Centered, fully visible, simple solid pure white
background, sticker style, no shadow, no ground line, no background
objects, no text.
```

### cat-ears — уши из ящика (hard; ящик ВНУТРИ спрайта)

```
Only a pair of small black cat ears with pink inner side sticking up from
behind the edge of a wooden drawer, nothing else of the cat visible.
Flat gouache children's book illustration style matching the attached
reference exactly. Centered, fully visible, simple solid pure white
background, sticker style, no shadow, no ground line, no background
objects, no text.
```

Расширение пула (сцены 2–3, потом): те же позы с другими раскрасками —
«black and white tuxedo», «calico», «cream», «brown tabby» вместо
ginger/grey/smoky в тех же промптах.

---

## Подготовка файлов после генерации

Спрайты:

1. Вырезать фон: remove.bg / Photoshop / Photopea → прозрачный PNG.
2. Если остался белый ореол — эрозия контура на 1 px (Layer → Matting →
   Defringe/Remove White Matte).
3. Уменьшить до высоты **512 px**, сохранить PNG в `assets/images/cats/`.

Фон:

1. Обрезать до 4:3, привести к 2048×1536.
2. Экспорт WebP q≈80 (или JPEG q≈85, если WebP не выходит) — цель ≤ 500 КБ.
3. Проверить на глаз: нет ли случайно нарисованного кота/животного. Если есть —
   перегенерировать (кот в фоне ломает механику).

## Имена файлов (финальные, кладём сюда)

```
assets/images/cats/
  style-anchor.png          (референс, в игру не входит)
  kitchen-bg.webp
  cat-sit-ginger.png
  cat-sit-grey.png
  cat-peek-basket.png
  cat-peek-pot.png
  cat-tail.png
  cat-ears.png
```

Когда файлы появятся — я подключаю их в `src/data/catsScenes.ts`
(координаты точек подгоняю по фону) и собираю экран.
