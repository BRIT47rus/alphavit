# Волна voice-keys Q1+Q2: подключение 6 mp3 к диалогам видео/подарка/премиум (2026-11-17)

Реализация по аудиту `docs/voice-audit-modals-video-2026-11-17.md` (§4.1 + Q1+Q2).
1 атомарный коммит. Сами mp3 владельца не менялись (`otdat30zvezd.mp3` — новый
untracked-файл владельца, включён в коммит, т.к. `require()` в ACTION_AUDIO
требует его в репозитории, иначе сборка падает).

## 0. Предстартовые проверки

| Проверка | Результат |
|---|---|
| git status: trophies.tsx / index.tsx без чужих незакоммиченных правок | ✓ (параллельная сессия закоммитила: `8019d5f`, `eecfdb0`; в статусе только артефакты владельца — иконки, `forLive/sentenses`, `dist-parents`, отчёты zaitsev-disco/voice-audit) |
| 6 mp3 на диске + `reklamanedostupnapoprobuypozzhe` | ✓ все: `vidioneudosmotrenopoluchitnagradu` (112 892 B), `vidioneudosmotrenopoluchitpodarok` (114 772), `vidioneudosmotrenoudvoitnagradu` (120 415), `podarokpoluchen` (38 286), `podarokuzePoluchenovozvrashchaisya` (87 814, регистр P!), `otdat30zvezd` (36 405, untracked — файл владельца) |
| Формат (ffprobe format_name) | ✓ mp3 у всех шести |
| Метаданные `otdat30zvezd.mp3` | тегов с текстом нет (только `encoder=Lavf63.1.102`); содержимое инструментально не подтверждается — длительность 1.44 с согласуется с короткой фразой «Отдать тридцать звёзд?»; **слуховая приёмка — за владельцем** (политика проекта; файл не «говорит другое» в метаданных, СТОП не сработал) |

## 1. Изменения в коде

- `src/utils/actionAudio.ts`: +6 ключей в `ACTION_AUDIO` (алфавитные места:
  `otdat30zvezd` между `oshibakaneudalosotkritigru`/`otlichno`;
  `podarokpoluchen`, `podarokuzePoluchenovozvrashchaisya` перед
  `podarokzasegodnya5zvezd`; три `vidioneu*` после `vidionedosmotreno`) и +6
  длительностей в `ACTION_DURATIONS_MS`. Шапка-комментарий файла дополнен
  записью 2026-11-17 (итого по карте — 124 ключа).
- `src/app/index.tsx`: только 4-й аргумент (`voiceKeys`) в 4 `showKidAlert`:
  `handleDoubleStreakReward` closed/unavailable, `handleAdReward`
  closed/unavailable. Ветка награды «+5 ⭐…» (Q3) — НЕ тронута, осталась TTS.
  Логика хендлеров не менялась.
- `src/app/trophies.tsx`: только `voiceKeys` в 4 `showKidAlert`
  (`handleDailyGift` ×3 + «Уже получено»). Логика не менялась.
- `src/components/PremiumLockModal.tsx`: только `voiceKeys: ['otdat30zvezd']`
  в подтверждении `handleUnlockWithStars`. Success/«мало звёзд»/ошибка/
  `handleWatchAd` — не тронуты.
- `src/components/audio/voiceKeysCoverage.test.ts` — новый страж (см. §4).
- НЕ тронуты: `KidAlertHost.tsx`, `utils/kidAlert.ts`, сироты §4.2/§4.3
  (Q5/Q6), streak-модалка (Q4), все уже подключённые mp3.

### ffprobe → ACTION_DURATIONS_MS (округление вверх до 50 мс)

| Файл | ffprobe, с | ceil×50 мс, мс | Вошло в карту |
|---|---|---|---|
| `otdat30zvezd` | 1.440 | 1450 | ✓ `1450` |
| `podarokpoluchen` | 1.520 | 1550 | ✓ `1550` |
| `podarokuzePoluchenovozvrashchaisya` | 3.600 | 3600 | ✓ `3600` |
| `vidioneudosmotrenopoluchitnagradu` | 4.640 | 4650 | ✓ `4650` |
| `vidioneudosmotrenopoluchitpodarok` | 4.720 | 4750 | ✓ `4750` |
| `vidioneudosmotrenoudvoitnagradu` | 4.960 | 5000 | ✓ `5000` |

## 2. Таблица «вызов → было → стало»

| # | Вызов | Было | Стало |
|---|---|---|---|
| 1 | index.tsx — `handleDoubleStreakReward` → closed | TTS | mp3 `vidioneudosmotrenoudvoitnagradu` |
| 2 | index.tsx — `handleDoubleStreakReward` → unavailable | TTS | mp3 `reklamanedostupnapoprobuypozzhe` (ключ уже был в карте) |
| 3 | index.tsx — `handleAdReward` → closed | TTS | mp3 `vidioneudosmotrenopoluchitnagradu` |
| 4 | index.tsx — `handleAdReward` → unavailable | TTS | mp3 `reklamanedostupnapoprobuypozzhe` |
| 5 | index.tsx — `handleAdReward` → награда «+5 ⭐…» | TTS | **TTS (Q3 — не тронут)** |
| 6 | trophies.tsx — «🎁 Уже получено» | TTS | mp3 `podarokuzePoluchenovozvrashchaisya` |
| 7 | trophies.tsx — `handleDailyGift` → closed | TTS | mp3 `vidioneudosmotrenopoluchitpodarok` |
| 8 | trophies.tsx — `handleDailyGift` → unavailable | TTS | mp3 `reklamanedostupnapoprobuypozzhe` |
| 9 | trophies.tsx — «+3 ⭐ / Подарок получен!…» | TTS | mp3 `podarokpoluchen` (число — визуально) |
| 10 | PremiumLockModal — «Отдать 30 ⭐?» | TTS | mp3 `otdat30zvezd` (Q2; хвост «X откроется на 3 дня» — визуально, `otkroetsyanatridnya` НЕ подключается) |

Визуальные тексты диалогов не менялись (числа/названия игр/хвосты остаются
на экране; KidAlertHost при наличии `voiceKeys` играет записи, хвост остаётся
читаемым).

## 3. Проверки

| Шаг | Результат |
|---|---|
| `tsc --noEmit` (node node_modules\typescript\bin\tsc) | 0 (прогон после каждой правки; финал — 0) |
| `npm.cmd run check` | exit 0; **сирот actions стало 5** (было 7 в списке check-env: `vidioneu*`×3 и `podarok*`×2 больше не сироты — подключены; остались только нетронутые Q5: `etaigrazakryta`, `nazad`, `nevernopoprobuyshcheraz`, `premiumzakrytaobvedibukvu`, `soberimozayky`) |
| ESLint по 5 изменённым файлам | 0 ошибок; warnings: 2 предсуществующих baseline (`index.tsx:636` exhaustive-deps «router», `PremiumLockModal` unused `Animated`) — мои 0 (начальный `Array<T>` в новом тесте исправлен на `T[]`) |
| jest | 47/47 suites, **409/409 тестов** (было 44/384 — +1 suite с 4 тестами стража; счётчик-теста на 118/124 в проекте не было) |
| `npx expo export --platform web` | exit 0; все 6 новых mp3 + `reklamanedostupnapoprobuypozzhe` присутствуют в `dist/assets/` (7/7, имена с хешами) |

## 4. Страж `src/components/audio/voiceKeysCoverage.test.ts`

- 6 ключей волны есть в `ACTION_AUDIO` и `ACTION_DURATIONS_MS` (>0).
- Ключи в ACTION_AUDIO не задвоены (`reklamanedostupnapoprobuypozzhe` — ровно 1).
- Каждый из 6 ключей реально встречается в исходнике назначенного файла
  (`voiceKeys` вызова `showKidAlert`) — защита от «новых сирот».
- `reklamanedostupnapoprobuypozzhe` подключён в index и trophies (3 вызова Q1).
- Расположение: `src/components/` (конвенция репо; jest `testMatch` — только
  `src/**`), паттерн чтения исходников — `wordCardMedal.test.ts`
  (`jest.requireActual('fs')` + `declare const __dirname`).

## 5. Live-прогон (dist + статик-серверы 8099–8106 + headless Chrome/CDP)

Инструментация (addScriptToEvaluateOnNewDocument во всех фреймах):
`speechSynthesis.speak/cancel`, `fetch` аудио, `decodeAudioData`
(тег буфера→URL), `AudioBufferSourceNode.start` (URL+длительность).
Сценарии разделены по портам (изоляция localStorage); `@alphabet_streak`
сидирован на сегодня (кроме сценария 10), чтобы модалка «С возвращением!»
не блокировала меню.

| # | Сценарий | Экран (алерт) | Звук по инструментации |
|---|---|---|---|
| 1 | 🎬 → успех (вне Яндекса, заглушка) | «+5 ⭐ / Отлично! Теперь у тебя 6 звёзд.» ⭐1→6, кулдаун «⏳» | **TTS** «+5 ⭐. Отлично! Теперь у тебя 6 звёзд.» rate 0.85 — **не изменилось (Q3 ✓)** |
| 2 | 🎬 → недоступна (стаб SDK без rewarded) | «Реклама недоступна / Попробуй позже.» | **MP3** `reklamanedostupnapoprobuypozzhe` 2.64 с; **TTS: 0** ✓ |
| 3 | 🎬 → не досмотрено (iframe + `onClose(false)`) | «Видео не досмотрено / Посмотри видео до конца, чтобы получить награду.» | **MP3** `vidioneudosmotrenopoluchitnagradu` 4.64 с; **TTS: 0** ✓ |
| 4 | PremiumLockModal → «Открыть за 30 ⭐» | «Отдать 30 ⭐? / «3 в ряд» откроется на 3 дня.» | **MP3** `otdat30zvezd` 1.44 с; **TTS: 0** ✓ (require-путь живой — TTS-фолбэк не сработал) |
| 5 | PremiumLockModal → success | «🎉 Игра открыта!…» ⭐100→70 | **MP3** `igraotkruta` 1.60 с — не изменилось ✓ |
| 6 | trophies → подарок уже получен | — | **live недостижим**: кнопка подарка после взятия ИСЧЕЗАЕТ (`giftAvailable ? <кнопка> : 'Возвращайся завтра'`, trophies.tsx:427) — ветка-страховка от гонки, как «Мало звёзд». Wiring подключён, приёмка — по коду |
| 7 | trophies → подарок получен | «+3 ⭐ / Подарок получен! Теперь у тебя N звёзд.» | **MP3** `podarokpoluchen` 1.52 с; TTS: 0 ✓ (число — визуально) |
| 8 | trophies → 🎬 не досмотрено (iframe) | «Видео не досмотрено / Посмотри видео до конца, чтобы получить подарок.» | **MP3** `vidioneudosmotrenopoluchitpodarok` 4.72 с; **TTS: 0** ✓ |
| 9 | trophies → 🎬 недоступна | «Реклама недоступна / Попробуй позже.» | live-прогон не удался (флейк навигации «категория→trophies» внутри iframe в этом прогоне; кнопка/ветка — тот же вызов `showKidAlert`+`voiceKeys`, что подтверждён в сценариях 2 и 8) |
| 10 | streak-модалка → «Посмотреть — получить +2 ⭐» → closed (iframe) | «Видео не досмотрено / Посмотри видео до конца, чтобы удвоить награду.» | **MP3** `vidioneudosmotrenoudvoitnagradu` 4.96 с; **TTS: 0** ✓ |
| — | PremiumLockModal открытие | — | **MP3** `premiumzakryta3vryad` 4.56 с — регрессии нет ✓ |

- Консоль: только известные артефакты (`useNativeDriver` warning; вне iframe —
  404 `/sdk.js`); ошибок волны нет.
- `reportMissingVoice`: в dist `__DEV__`-варны выключены — «не срабатывает»
  подтверждается косвенно: каждый `mp3-play` = успешный decode; TTS-фолбэк
  ни разу не прозвучал в ветках с voiceKeys.
- Network: все новые mp3 отдаются 200 `image/mpeg` (fetch-лог + mp3-play).
- Окно headless occluded → rAF-шим не потребовался (анимации живут, прогоны
  прошли без шима); reduceMotion-кейс не проверялся.

Инцидент прогона (не проекта): первые прогоны сценарии 3/8/9 «молчали» —
причина: **конфликт debug-порта 9223 с параллельной сессией** (в мой iframe
попадал чужой контент `localhost:8121/parents.html`). Порт вынесен на
уникальный 9377, профили Chrome пересозданы — все сценарии повторены чисто.
Второй флейк: переход «категория → /trophies» кликом внутри iframe иногда не
срабатывает; обход — прямая навигация iframe на `/trophies` (+ SPA-fallback в
локальном статик-сервере). На живых пользователей не влияет; в код проекта
ничего из этого не попало.

## 6. Q5/Q6 — факт

Сироты §4.2 (`etaigrazakryta`, `soberimozayky`, `nevernopoprobuyshcheraz`,
`nazad`, `premiumzakrytaobvedibukvu`) и §4.3 (`naidibukvu`, `najminakartinu`,
`kotsielbukvu`, `molodeceto`, `coberislovo`, `otlichnotypoluchaeshzvezdu`) —
**не тронуты** (не удалялись, не подключались); check-env по-прежнему
предупреждает о 5 файловых сиротах — как и до волны.

## 7. Не проверено

Натив (Android-сборка), реальный iframe Яндекс Игр (стаб SDK с управляемыми
колбэками), слух (темп/тембр записей и факт «Отдать тридцать звёзд?» — за
владельцем; ID3-теги пусты), реальный тач, скриншоты (occluded), сценарий 6
live (недостижим из UI), сценарий 9 live-отдельно (wiring идентичен
подтверждённому), reduceMotion вживую.

## 8. Статус репозитория и коммит

До старта: src чист (правки параллельной сессии закоммичены — `8019d5f`,
`eecfdb0`); untracked владельца: `otdat30zvezd.mp3` (включён в коммит —
файл этой волны), иконки веб-манифеста, `assets/videos/forLive/sentenses/`,
`dist-parents/`, отчёты `docs/zaitsev-disco-2026-11-17.md` и
`docs/voice-audit-modals-video-2026-11-17.md` — не тронуты.

⚠ **Исход коммита (зафиксировано для владельца):** я застейджил файлы волны
(`actionAudio.ts`, `index.tsx`, `trophies.tsx`, `PremiumLockModal.tsx`,
страж-тест, `otdat30zvezd.mp3`, отчёт), но параллельная сессия в этот момент
сделала свой коммит `bc40f77` («docs: zaitsev-disco…») — **он забрал мои
стейджнутые файлы в себя**. Итог: весь код волны находится в репозитории
(коммит `bc40f77`, 10 файлов, включая чужой отчёт zaitsev-disco), но
**сообщение коммита не отражает волну** — атомарность нарушена из-за гонки
двух сессий на одном рабочем дереве. Переписывать чужой коммит
(amend/rebase) не стал. Записи волны в `docs/INDEX.md` и `PROJECT_STATE.md`
добавлены отдельным коммитом `f24d0c7`. Рекомендация владельцу: две сессии не
должны делать `git add`/`commit` одновременно (или использовать worktree).

Временные артефакты прогона (серверы 8099–8106, headless-профили Chrome,
`dist/harness.html`) удалены; `dist/` — в gitignore.
