# «Рисуй-ка» на сайте bukwosha.ru — материалы для добавления

Собрано 2026-12-14. Всё готово к копированию в `showcase/` — сама витрина
не тронута (там несохранённые правки владельца). Ниже: что куда положить,
как назвать и что проверить после сборки.

## 1. Куда что класть

| Что | Файл отсюда (apps/risuyka/site/) | Куда положить (showcase/) | URL на сайте |
|---|---|---|---|
| Страница игры | `igry/risuyka.html` | `src/pages/igry/risuyka.html` | `/igry/risuyka/` |
| Статья «Рисование для дошкольников» | `articles/risovanie-dlya-doshkolnikov.html` | `src/pages/poleznoe/risovanie-dlya-doshkolnikov.html` | `/poleznoe/risovanie-dlya-doshkolnikov/` |
| Статья «Игры для двоих» | `articles/igrat-vdvoem-domashnie-igry.html` | `src/pages/poleznoe/igrat-vdvoem-domashnie-igry.html` | `/poleznoe/igrat-vdvoem-domashnie-igry/` |
| Статья «Речь через рисование» | `articles/razvivaem-rech-cherez-risovanie.html` | `src/pages/poleznoe/razvivaem-rech-cherez-risovanie.html` | `/poleznoe/razvivaem-rech-cherez-risovanie/` |
| Скриншоты (3 шт., 1200×750, **без банеров РСЯ**) | `screens/risuyka/01-menu.webp` `02-risovanie.webp` `03-druzya.webp` | `src/assets/screens/risuyka/` (та же папка) | `/img/screens/risuyka/…` |
| Обложка плитки каталога (480×252) | `screens/risuyka/og-thumbs-risuyka.webp` | `src/assets/og-thumbs/risuyka.webp` — **переименовать** | `/img/og-thumbs/risuyka.webp` |
| Иллюстрации статей (1200×750) | `poleznoe/risovanie-dlya-doshkolnikov.webp` и др. | `src/assets/poleznoe/` (имена уже правильные) | `/img/poleznoe/…` |
| Логотип игры (512×512) | сгенерировать по промпту (см. ниже) | `src/assets/games/risuyka.webp` | `/img/games/risuyka.webp` |

Папки `src/assets/…` при сборке попадают в `/img/…` на сайте. Плейсхолдеры
`<!--HEADER-->` / `<!--FOOTER-->` / `<!--AD_SLOT-->` и `https://bukvosha.example`
в страницах оставлены как в остальных страницах витрины — их подставляет
`scripts/build.mjs`, ничего руками менять не надо.

## 2. Логотип: промпт для ГигаЧата

**Основной промпт** (копировать целиком):

```
Нарисуй логотип детской браузерной игры для детей 2–7 лет. Весёлый рыжий
котёнок-художник в синем берете держит в лапе большой жёлтый карандаш и
широко улыбается. Вокруг котёнка — яркая радуга, весёлые цветные кляксы и
звёздочки. Плоская мультяшная векторная графика, толстые мягкие контуры,
яркие тёплые цвета: жёлтый, оранжевый, голубой, зелёный. Котёнок по центру,
композиция круглая, фон — нежно-голубой градиент. Стиль современных детских
обучающих приложений, аккуратно и добротно. Без текста и надписей.
Квадратный формат 1:1.
```

Если в логотипе нужна надпись (по желанию), добавьте в конец промпта:
`Вверху крупная детская надпись «Рисуй-ка» — каждая буква своего цвета.`

Два запасных варианта:

```
Милый рыжий котёнок выглядывает из-за большого белого листа бумаги, на
котором нарисована весёлая цветная мазня-солнышко. В лапе — кисточка.
Плоская векторная иллюстрация для детского приложения, мягкие контуры,
нежно-жёлтый фон, круглая композиция, без текста, квадрат 1:1.
```

```
Логотип-иконка: цветной карандаш рисует радугу-волну, за карандашом —
след из разноцветных отпечатков кошачьих лапок. Плоский минимализм,
яркие цвета, голубой фон, без текста, квадрат 1:1.
```

**Как сохранить:** скачайте лучший вариант, приведите к квадрату 512×512
и сохраните в WebP:

```
ffmpeg -i logo.png -vf "scale=512:512" -c:v libwebp -q:v 85 risuyka.webp
```

Положить: `showcase/src/assets/games/risuyka.webp` → на сайте файл будет
по адресу `/img/games/risuyka.webp` (так же названы логотипы других игр:
`games/trace-letter.webp`, `games/snake.webp`).

### 2.1. Иллюстрации статей — промпты ГигаЧата

Сейчас в статьях стоят скриншоты игры (готовые, лежат в `poleznoe/`).
Если захочется нарисованных иллюстраций — все промпты (логотип, три статьи,
обложка плитки) собраны в одном файле **`gigachat-prompts.txt`** рядом с этим
README: копируйте нужный, а готовую картинку приводите к размеру 1200×750
командой оттуда же. Важно: HTML статей объявляет `og:image` как 1200×750 —
сборка сайта сверяет эти цифры с реальным файлом, при другом размере будет
ошибка сборки. Имя файла менять нельзя: `risovanie-dlya-doshkolnikov.webp`,
`igrat-vdvoem-domashnie-igry.webp`, `razvivaem-rech-cherez-risovanie.webp`.

## 3. Кусочки для вставки в существующие страницы

### 3.1. Плитка в каталоге `/igry/` (`src/pages/igry.html`)

В категорию **«Играем»** (`details#igry-igraem`, после «Мозаики») добавить:

```html
<li class="pechat-tile">
  <a class="pechat-tile__link" href="/igry/risuyka/">
    <img class="pechat-tile__cover" src="/img/og-thumbs/risuyka.webp" width="480" height="252" loading="lazy" decoding="async" alt="">
    <span class="pechat-tile__body">
      <h3 class="pechat-tile__title">Рисуй-ка</h3>
      <span class="pechat-tile__desc">Рисуем и угадываем - одному или с друзьями по ссылке.</span>
      <span class="pechat-tile__meta">до 4 друзей</span>
    </span>
  </a>
</li>
```

И поднять счётчик категории «Играем»: `<span class="pechat-cat__count">6</span>` → `7`.

### 3.2. Список `ItemList` в шапке `/igry/` (JSON-LD)

Добавить позицию (следующий номер):

```json
{ "@type": "ListItem", "position": 22, "name": "Рисуй-ка", "url": "https://bukvosha.example/igry/risuyka/" }
```

### 3.3. Карточка на главную (по желанию)

В `src/pages/index.html`, в сетку `game-grid`:

```html
<article class="game-card game-card--risuyka">
  <span class="badge badge--play game-card__badge">Играть</span>
  <a class="game-card__link" href="/igry/risuyka/" aria-labelledby="card-title-risuyka card-label-risuyka"><span class="visually-hidden" id="card-label-risuyka">- подробнее и играть</span></a>
  <div class="game-card__head">
    <img decoding="async" loading="lazy" class="game-card__logo" src="/img/games/risuyka.webp" width="96" height="96"
      alt="Логотип игры «Рисуй-ка» - котёнок-художник с карандашом">
    <div>
      <h3 class="game-card__title" id="card-title-risuyka">Рисуй-ка</h3>
      <p class="game-card__text">
        Рисовалка и угадайки для 2–7 лет: Котёнок рисует - угадай, «одной линией»,
        невидимые чернила. И игра с друзьями по ссылке: общий холст, чат и крокодил.
      </p>
      <span class="game-card__cta">Играть →</span>
    </div>
  </div>

  <section class="slider" aria-label="Скриншоты игры Рисуй-ка">
    <div class="slider__track">
      <img decoding="async" loading="lazy" src="/img/screens/risuyka/01-menu.webp" alt="Меню игры «Рисуй-ка»" width="1200" height="750" fetchpriority="high">
      <img decoding="async" src="/img/screens/risuyka/02-risovanie.webp" alt="Задание «Нарисуй одной линией» и палитра" width="1200" height="750" loading="lazy">
      <img decoding="async" src="/img/screens/risuyka/03-druzya.webp" alt="Комната с друзьями: общий холст и чат" width="1200" height="750" loading="lazy">
    </div>
    <button class="slider__btn slider__btn--prev" type="button" aria-label="Предыдущий скриншот">‹</button>
    <button class="slider__btn slider__btn--next" type="button" aria-label="Следующий скриншот">›</button>
    <div class="slider__dots" aria-hidden="true"><span class="is-active"></span><span></span><span></span></div>
  </section>
</article>
```

⚠️ Модификатору `game-card--risuyka` нужен фон в `css/main.css` (у соседей
свои подложки). Либо скопируйте блок `.game-card--cifry` и поменяйте цвет,
либо временно используйте существующий класс.

### 3.4. Ссылки из уже существующих страниц (перелинковка)

Где уместно добавить ссылку на `/igry/risuyka/`:

- `src/pages/igry/risovalka.html` — блок «Другие игры «Буквоши»»;
- статья «Как нарисовать поэтапно» — она генерируется скриптом
  `scripts/poetapno-pages.mjs`, ссылку добавить в его шаблон;
- `/poleznoe/` (индекс «Полезного») — новые статьи сами попадут в список,
  если он собирается автоматически; иначе добавить вручную.

## 4. Скриншоты (уже сняты)

Три кадра 1200×750 сняты с рабочего приложения с вырезанными банерами РСЯ:

1. `01-menu.webp` — меню игры: 6 режимов + «Играть с друзьями»;
2. `02-risovanie.webp` — рисование: задание «Нарисуй одной линией», палитра 24 цвета;
3. `03-druzya.webp` — комната с другом: холст + чат.

Исходники PNG — в `.playwright-mcp/site/`. Если захочется «дизайнерские»
кадры — заменить те же имена файлов, ничего в вёрстке править не нужно.

## 5. Чек-лист после копирования

1. Скопировать файлы по таблице из п. 1 (и логотип из п. 2).
2. Вставить плитку и ItemList-позицию (п. 3.1–3.2), по желанию — карточку на главную (п. 3.3).
3. `npm run build` в `showcase/` — сборка сама подставит шапку/футер/рекламу,
   добавит VideoGame-схему странице `/igry/risuyka/` и проверит SEO-обязательства.
4. Убедиться, что `/igry/risuyka/` и три статьи появились в `dist/sitemap.xml`
   (sitemap собирается из страниц автоматически).
5. Проверить build-report.json: ошибок нет, внутренние ссылки не битые.
6. Деплоить витрину как обычно.
