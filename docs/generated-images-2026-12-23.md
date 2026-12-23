# Генерация недостающих картинок — волна 2026-12-23

Цель: закрыть оставшиеся эмодзи-фолбэки в приложении сгенерированными детскими webp-картинками.

## Что сгенерировано

Модель: `google/gemini-3.1-flash-lite-image` через Cloud.ru Foundation Models (`POST https://foundation-models.api.cloud.ru/v1/chat/completions`, ключ `CLOUD_RU_API_KEY` из `.env`). В запросе передан `image_config: { aspect_ratio: '1:1' }` — модель отдаёт JPEG 1024×1024 (data URL в `choices[0].message.images[0].image_url.url`).

Единый стиль: детская книжная иллюстрация для детей 2–7 лет, один крупный объект по центру, тёплый кремовый фон без сцены, пастельные цвета, акварельная текстура, тонкий коричневый контур, без текста/рамки/людей.

Конвертация: `ffmpeg` → `libwebp`, 1024×1024, `-quality 82 -compression_level 6 -preset picture`, метаданные удалены.

| Файл (`assets/images/words/`) | Объект | Размер | Где применён |
|---|---|---:|---|
| `moloko.webp` | прозрачный стеклянный стакан с белым молоком | 19 582 Б | `missingLetterPuzzles.ts` (МОЛОКО), `spotItData.ts` (МОЛОКО) |
| `parusnik.webp` | деревянный парусник с белым парусом и красным флажком | 25 808 Б | `spotItData.ts` (ПАРУСНИК) |
| `flag.webp` | красный развевающийся флажок на деревянном древке | 19 872 Б | `spotItData.ts` (ФЛАГ) |
| `chay.webp` | голубая чашка с чаем, лимоном и паром | 41 806 Б | `buildWordImages.ts` (ЧАЙ → ребус ЧАЙНИК) |
| `vol.webp` | добрый коричневый вол (бык) с колокольчиком | 37 492 Б | `buildWordImages.ts` (ВОЛ → ребус ВОЛК) |
| `nos.webp` | детский мультяшный носик | 24 486 Б | `buildWordImages.ts` (НОС → ребус НОСКИ) |

Дополнительно в `spotItData.ts` подключён уже существовавший `kit.webp` для КИТ (раньше в spot-it оставался эмодзи, хотя файл в `assets/images/words/` был).

## Что изменилось в коде

- `src/data/missingLetterPuzzles.ts` — все 47 пузлов с картинками (`МОЛОКО` больше не эмодзи).
- `src/data/spotItData.ts` — все 56 уникальных слов / 67 объектов с картинками (добавлены МОЛОКО, ФЛАГ, КИТ, ПАРУСНИК).
- `src/data/buildWordImages.ts` — добавлены ЧАЙ, ВОЛ, НОС (резолвер ребусов).
- `src/data/rebuses.ts` — `REBUS_EMOJI` пуст; обновлены комментарии.
- `src/data/rebuses.test.ts` — тест проверяет, что эмодзи-фолбэк не нужен.
- `src/data/buildWordImages.test.ts` — ключи карты проверяются по пулу build-word и словам-картинкам ребусов (заодно исправлен старый падающий тест на ЁЖ).
- `scripts/generate-image.mjs` — переиспользуемый CLI: промт со стилем → Cloud.ru → JPEG → ffmpeg WebP 1024×1024 q82 → `assets/images/words/<name>.webp`.

## Проверки

- `tsc` — без новых ошибок (только известные ошибки `laberint-game`).
- `eslint` изменённых файлов — 0 ошибок (1 старое предупреждение `react-hooks/set-state-in-effect` в `rebus.tsx`).
- `jest src/data/buildWordImages.test.ts src/data/rebuses.test.ts --runInBand` — 16/16.
- `expo export --platform web` — OK, новые webp попали в сборку.

## Осталось

На момент волны 1 в `LOGOPEDIYA_WORD_ART` оставалось 100 слов без картинок; они закрыты волнами 2–3 (итог — `docs/images-emoji-audit-2026-12-23.md`).
