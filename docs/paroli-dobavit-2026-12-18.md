# «Секретный пароль из слогов» — ассеты собраны

Все 46 слов задания обеспечены картинками и озвучкой.

## Картинки

`showcase/src/assets/paroli/` — 46 WebP (512×512, ~566 КБ всего):

- 5 найдены в `assets/images/words/`: `lisa`, `okno`, `gora`, `luna`, `more`;
- 40 сконвертированы из `assets/temp` (q82); для «Горы» стоит копия `gora.webp` как `gory.webp`;
- оригиналы из `assets/temp` удалены.

## Аудио

Новые 27 записей (записаны 2026-12-18) перенесены из `assets/temp` и сжаты:

- **оригиналы** (200 кбит/с, 44.1 кГц, моно) → `assets/audio/bukvi/words/` — для переиспользования в игре;
- **для сайта** (96 кбит/с, 44.1 кГц, моно, MP3) → `showcase/src/assets/audio/words/` — 27 файлов, 552 КБ → 277 КБ.

Новые файлы: `lopata.mp3`, `topor.mp3`, `svecha.mp3`, `vorota.mp3`, `strekoza.mp3`,
`pero.mp3`, `kolosok.mp3`, `pole.mp3`, `palto.mp3`, `lampa.mp3`, `krysha.mp3`, `zabor.mp3`,
`ogorod.mp3`, `pylesos.mp3`, `kniga.mp3`, `bizon.mp3`, `ruka.mp3`, `igra.mp3`, `koleso.mp3`,
`gory.mp3`, `cvety.mp3`, `dynya.mp3`, `depo.mp3`, `samovar.mp3`, `pirog.mp3`, `pismo.mp3`, `poni.mp3`.

Дубль `assets/temp/Рука.mp3` (полная копия `ruka.mp3`) удалён.
Ещё 19 записей были найдены ранее в `assets/audio/ru/words` и `assets/audio/bukvi/words` и уже подключены.
Итого в `showcase/src/assets/audio/words/` 46 нужных слов задания озвучены записями.
