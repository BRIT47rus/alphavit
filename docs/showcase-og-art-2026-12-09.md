# og-обложки и иллюстрации статей: волна 2 (2026-12-09)

Применены 45 картинок владельца (ГигаЧат) из `showcase/src/assets/og/*.jpeg`.

## Конвертация (ffmpeg)

- **og-обложки, 33 шт:** исходники 2912×1440 (и пара 2496×1664/2720×1536) →
  `scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630` → `og/og-<имя>.jpg` (q4, три файла q6: og-katalog/og-en/og-bukvosha). Вес ≤78 КБ.
- **Иллюстрации статей, 12 шт:** → `scale=1200:750:...` → `src/assets/poleznoe/<slug>.webp` (libwebp q78, 16–36 КБ).
- Оригиналы .jpeg удалены из `og/` (билдер копирует всё содержимое папки в dist).

## Применение

### Новые og (23)
og-index (главная), og-bukvosha, og-vozrast, og-3-4-goda, og-5-6-let, og-6-7-let,
og-laberint, og-word-album, og-trenazher-chteniya, og-treker-bukv, og-katalog,
og-trafarety, og-en, og-generator, og-rebenok-znaet-bukvy-no-ne-chitaet,
og-kak-nauchit-pisat-pechatnye-bukvy, og-kak-vybrat-pervuyu-propis,
og-propisi-dlya-levshej, og-skolko-zanimatsya-s-doshkolnikom,
og-podgotovka-k-shkole-za-3-mesyaca, og-fonematicheskiy-sluh-igry,
og-bukvy-v-2-3-goda, og-pervyj-klass-adaptaciya.

### Арт-замены og (10)
og-vnimanie, og-knizhki, og-hodilki, og-pazly-slova, og-golovolomki,
og-diktanty, og-logopediya, og-poetapno, og-mir, og-english.

### Иллюстрации статей + `<figure class="article-ill">` (12)
zagadki-pro-bukvy, chistogovorki-i-skorogovorki, palcikovye-igry,
tverdye-i-myagkie-soglasnye, kubiki-zayceva-doma, slovarnye-slova-kak-uchit,
metodiki-obucheniya-chteniyu, neyroigry-dlya-detey (фабрика `vnimanie-pages.mjs`),
test-gotov-k-shkole, kalendar-zanyatiy-30-dney, slovesnye-igry-v-dorogu,
rebenok-putaet-bukvy.
Точка вставки: после `<!--AD_SLOT-->`; у palcikovye-igry и kubiki-zayceva-doma
AD_SLOT нет — после hero-panel. alt = h1 статьи.

## Правки build.mjs

1. **Главная:** при пустых сегментах URL ищется `og-index.jpg` (раньше главная
   оставалась на дефолтной og-cover).
2. **OG_HUB_FALLBACK** + `knizhki`, `hodilki`, `pazly-slova`, `trafarety`:
   листы этих разделов наследуют обложку раздела (218 трафаретных листов
   получают og-trafarety вместо og-cover).

## Проверки

- build 0/0, 666 страниц.
- og fetch ключевых страниц (см. список выше) — og:image = /img/og/og-<сегмент>.jpg.
- Веса: og ≤78 КБ, статьи ≤36 КБ.

## Не проверено / осталось

- og глазами (владельцу): og-index, og-bukvosha, 10 арт-замен хабов.
- Незакрытые ранее: og-generator остаётся (теперь заменён), артовые замены
  og-uchim-cifry / og-teksty-dlya-chteniya — в силе.
- Волна «+30 сказок» владельца — картинки og/<slug> и skazki/<slug> готовит
  владелец; волна не входила в этот пуш.
