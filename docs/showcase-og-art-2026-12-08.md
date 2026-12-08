# og-обложки владельца: конвертация и применение (2026-12-08, вечер)

Владелец нарисовал ГигаЧатом 18 картинок из списка предложений («примени, оригиналы удали»).
Все сконвертированы ffmpeg, применены, оригиналы удалены.

## Что пришло и куда легло

**Апгрейд 5 GDI+-обложек** (артовые замены, те же имена):
`og-cifry.jpg`, `og-propisi-cifr.jpg`, `og-teksty.jpg`, `og-po-slogam.jpg`,
`og-primery-do-10-i-20.jpg` (2496×1664 → scale 1200, crop центр 1200×630, q4,
28-68 КБ).

**Новые обложки листов** (раньше наследовали каталог):
`og-slogaem-do-10.jpg`, `og-vychitaem-do-10.jpg`, `og-do-20.jpg`,
`og-propuski.jpg`, `og-domiki-2-5.jpg`, `og-domiki-6-10.jpg`,
`og-domik-shablon.jpg`, `og-cifra-1.jpg`, `og-cifra-10.jpg` (27-58 КБ).

**Иллюстрации статей** (первые 4 статьи с article-ill):
`src/assets/poleznoe/{uchim-cifry,sostav-chisla,primery-do-10-i-20,
teksty-dlya-chteniya-po-slogam}.webp` (2496×1664 → scale-increase + crop
1200×750, libwebp q78, 19-30 КБ). В 4 статьи вставлены `<figure
class="article-ill">` после hero (до AD_SLOT): cifry-pages.mjs ×3,
teksty-pages.mjs ×1.

## Изменение правила og-подстановки (build.mjs)

Порядок кандидатов перевёрнут: **точное имя сегмента первым**, обложка
каталога/сезона - второй. Причина: появились листы со своей обложкой
(`og-cifra-1.jpg`, `og-cifra-10.jpg`) - раньше родитель `propisi-cifr`
перебивал их. Семантика теперь «своя картинка всегда выигрывает»; листы без
своей, как и раньше, наследуют каталог. Проверено: `/cifra-1/` → og-cifra-1,
`/cifra-5/` → og-propisi-cifr, `/skazki/po-slogam/kolobok/` → og-kolobok.

## Проверки

- Размеры: og 1200×630 (выборочно проверено), webp RIFF-валидны.
- Вес: og ≤ 78 КБ, webp ≤ 30 КБ.
- build 0/0 (613 страниц); og:images статей и хабов выборочно проверены.
- Оригиналы .jpeg удалены из `src/assets/og/` (в dist не попадали бы).

## Не закрыто

- `og-generator.jpg` и артовые замены `og-uchim-cifry.jpg`,
  `og-teksty-dlya-chteniya-po-slogam.jpg` не нарисованы (эти страницы на
  GDI+ обложках или дефолте: generator - на og-cover).
- og глазами не проверялись (агент не читает картинки) - владельцу.
