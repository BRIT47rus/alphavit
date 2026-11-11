# docs/INDEX.md — карта отчётов

Один файл = одна строка. Разделение: **актуальные** (отчёты 2026-11 и новее — рабочие) и **архив** `docs/archive/` (отчёты ≤ 2026-10-31 — историческая база; сами отчёты не менялись, только путь). Три `.diff`-файла в docs/ — UTF-16-кодировка владельца, содержимое не трогать. Папка `responsive-review-2026-11-10/` — незакрытая работа владельца (**не трогать**). Итог реструктуризации — `docs-restructure-2026-11-10.md`.

## Актуальные

- `ad-button-cooldown-1min-2026-11-11.md` — кнопка 🎬: кулдаун 1 минута (`STAR_REWARD_COOLDOWN_MS`), бейдж `⏳ Nс` с живым секундным тиком (один `setInterval` с фокус-гейтом), кнопка задизейблена в кулдауне, модалка «⏳ Немного подожди» удалена (модалки сбоя рекламы оставлены).
- `menu-cards-fullscreen-2026-11-11.md` — меню/веб: центрирование неполного ряда категорий (3+1), slack в `gamesSizing` против обрезки плиток (790×392) + лента игр на мобильных, fullscreen мобильного браузера по жесту + PWA-манифест; попутно — фикс инверсии `isPhoneRole` (регресс категорий с коммита модалок).
- `fix-pulse-cards-header-modal-2026-11-10.md` — меню/модалки: амплитуда пульса по роли (десктоп 1.012), шапка над слоями + клиппинг тела (карточки при переходе не вылетают), PremiumLockModal/KidAlert full-screen на мобильных; скриншоты в `fix-pulse-cards-header-modal-2026-11-10/`.
- `main-screen-horizontal-fixes-2026-11-10.md` — меню: категории горизонтально на телефоне (подбор колонок по измеренной площади), резерв BackButton на обоих уровнях (шапка не прыгает), кнопки управления 52/44/40, единая idle-пульсация (`useIdlePulse`); скриншоты в `main-screen-horizontal-fixes-2026-11-10/`.
- `mobile-header-fix-2026-11-10.md` — меню: заголовок категории убран на < 1024, BackButton — влево от логотипа; побочно плитки игр появились на 568×320; скриншоты в `mobile-header-fix-2026-11-10/`.
- `fix-teaching-button-and-startup-music-2026-11-10.md` — фикс «Учимся» (обёртке подсказки вернуть flex: 1) + музыка с первого жеста в любом месте (тап до движка не теряется); скриншоты и CDP-замеры в `fix-teaching-button-and-startup-music-2026-11-10/screens/`.
- `docs-restructure-2026-11-10.md` — реструктуризация документации: расщепление паспорта и AGENTS.md, архив docs.
- `responsive-wave-D-2026-11-10.md` — волна D адаптивности: оверлей «Поверни телефон», баннер off на телефонах, пагинация study 12+12+9, «контент первый» по экранам; «после»-скриншоты в `responsive-wave-D-2026-11-10/screens/`.
- `blocking-loading-screens-2026-11-09.md` — блокирующие экраны загрузки: стартовый минимум (потолок 8 с) + гейт входа в игру (6 с).
- `media-preload-2026-11-09.md` — слоистая предзагрузка медиа Tier 0–3 (`src/utils/mediaPreloader.ts`).
- `media-loading-investigation-2026-11-09.md` — диагностика долгой загрузки медиа (обложки, чёрные ячейки, TTI).
- `media-loading-fix-2026-11-06.md` — долгая загрузка изображений/видео: expo-image + приоритеты (2026-11-06).
- `webp-logos-words-2026-11-09.md` — подключение webp-ассетов владельца: 17 логотипов, 79 слов, main-logo.png; фиксы экспорта и jest.
- `webp-wave2-2026-11-06.md` — Webp-волна 2: полный охват картинок по проекту + фикс растяжения логотипа на сплэше.
- `webp-wave3-2026-11-06.md` — Webp-волна 3: шесть правок по фидбеку владельца (MusicButton, конфетти, погодные частицы, молния).
- `refactor-large-files-2026-11-09.md` — разнос файлов > 1000 строк на модули без изменения поведения (таблица «было → стало»).
- `tts-audit-2026-11-09.md` — аудит TTS: живые места, 35 мёртвых фолбэков, план записи P1–P3.
- `match3-syllables-wave-b-2026-11-09.md` — волна B: записанные слоги в match3, уход от живого TTS, замеры.
- `bubbles-review.md` — ревью `bubbles.tsx` (read-only, 2026-11-02): баг-лист P1–P3.
- `bubbles-fix-2026-11-02.md` — bubbles: Wave 0 + P1/P2/P3 по ревью, 11 атомарных коммитов.
- `bubbles-weather-sound.md` — bubbles: фоновые звуки погод и событий (`weather-*.mp3`).
- `missing-letter-review.md` — ревью `missing-letter.tsx` (read-only, 2026-11-02).
- `missing-letter-fix.md` — missing-letter: фикс случайного старта, слова-награды, аудит TTS (блоки A–D).
- `missing-letter-fix-2026-11-02.md` — missing-letter: фикс P1-1, P2-1…4, P3-1…9 (10 атомарных коммитов).
- `missing-letter-tts-fix.md` — missing-letter: наложения фраз при старте, побуквенное TTS, mp3-склейки.
- `missing-letter-poteryalasbukva-once.md` — missing-letter: «Потерялась буква» только при первом входе и по 💡.
- `memory-audit-2026-11-03.md` — аудит «Мемори»: mp3-озвучка и UX (1474 строки прочитаны).
- `memory-audio-fix-2026-11-03.diff` — волна 1 «Мемори» (UTF-16 diff, кодировка владельца).
- `memory-no-tts-wave2-2026-11-03.diff` — волна 2 «Мемори»: речь только mp3 (UTF-16 diff).
- `memory-wave3-2026-11-03.diff` — волна 3 «Мемори» (UTF-16 diff, 2026-11-03).
- `snake-audit-2026-11-03.md` — аудит змейки: озвучка, UX, бэклог; правки внесены по ходу.
- `build-word-audit-2026-11-03.md` — аудит «Собери слово»: mp3-озвучка + победная цепочка без наложений.
- `build-sentence-audit-2026-11-03.md` — аудит озвучки «Собери предложение» (до записи владельцем).
- `build-sentence-audit-2026-11-05.md` — build-sentence: волна mp3-подключения после записи владельцем.
- `trophies-audit-2026-11-05.md` — аудит «Трофеи» + волны правок A–C (читать по конкретной задаче).
- `word-album-audit-2026-11-05.md` — аудит «Альбома слов»: убрать TTS, блок альбома в trophies, карточки.
- `project-review-2026-11-06.md` — комплексное read-only ревью проекта (база UI-волны).
- `responsive-review-2026-11-10/` — свежее ревью владельца: скриншоты 13 экранов × 10 вьюпортов + raw-аудиты JSON; UI-волна идёт.

## Архив (`docs/archive/` — отчёты ≤ 2026-10-31)

- `docs/archive/audio-audit.md` — аудит покрытия озвучки записями `assets/audio/` (2026-10-30).
- `docs/archive/audio-integration-2.md` — подключение новых записей по `Audio2.md` (102 слова + 27 слогов; 2026-10-30).
- `docs/archive/audio-new-assets.md` — новые аудио-записи: actions, styhi, слова (2026-10-29).
- `docs/archive/build-sentence-fixes.md` — доработка build-sentence: 1×P0 + 5×P1 + UX (2026-10-28).
- `docs/archive/build-sentence-iter2.md` — build-sentence: итерация 2 — прогрессия уровня между сессиями (2026-10-28).
- `docs/archive/build-sentence-report.md` — новая игра «Собери предложение» (2026-10-28).
- `docs/archive/letters-audio-integration.md` — записи букв/слов в остальных экранах, не study (2026-10-29).
- `docs/archive/letters-audio-update.md` — буквы 33/33 mp3 + 17 слов в study (2026-10-29).
- `docs/archive/music-sources.md` — источники и сжатие фоновой музыки (2026-10-27).
- `docs/archive/pictures-audit.md` — инвентаризация всех картинок проекта (2026-10-30).
- `docs/archive/review-4.md` — Ревью 4, сквозное read-only (2026-10-27).
- `docs/archive/review-5.md` — Ревью 5, работы 2026-10-27…28 (2026-10-28).
- `docs/archive/review-6.md` — Ревью 6: фокус — записанная озвучка + «Собери предложение» (2026-10-29).
- `docs/archive/review-7.md` — Ревью 7: фокус — озвучка по Audio2.md + Pictures.md (2026-10-30).
- `docs/archive/review-8.md` — Ревью 8: сквозная проверка (2026-10-31).
- `docs/archive/sfx-new-integration.md` — перегенерация SFX владельцем: 39 mp3 вместо 7 WAV (2026-10-30).
- `docs/archive/startup-audio-fix.md` — стартовая тишина: гейт «первый тап» для prefetch-монтирований (2026-10-30).
- `docs/archive/syllables-audio.md` — слоги 5-м аудио-каналом в build-word (2026-10-30).
- `docs/archive/video-sources.md` — видео-ассеты: инвентаризация и сжатие (2026-10-28).
- `docs/archive/voice-sequences.md` — утилита `playVoiceSequence`: склейка голосовых фраз (2026-10-30).
- `docs/archive/wave-0-report.md` — Wave 0: отчёт о выполнении по Ревью 4 (2026-10-27).
- `docs/archive/wave-0-r5-report.md` — Wave 0 по Ревью 5: 10 из 10 пунктов (2026-10-28).
- `docs/archive/wave-0-r7-report.md` — закрытие Ревью 7 (2026-10-30).
- `docs/archive/wave-0-r8-report.md` — Wave 0 по Ревью 8 (2026-10-31).

---

*Индекс ведёт все отчёты каталога; при добавлении отчёта — добавить строку в этот файл (вверх — свежие). Пути к номерам разделов платформы Яндекса (п. 1.19.1–3) — в `AGENTS.md`, «Веб/Яндекс — обязательные правила».*
