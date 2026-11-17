# Аудит: модалки закрытых игр + кнопка видео — какие фразы ещё озвучить (2026-11-17)

Режим: АУДИТ. Код не менялся (только чтение + этот отчёт). Предшественники:
`docs/tts-audit-2026-11-09.md` (P1/P2/P3, закрыто волной B), `docs/tts-debt-fix-2026-11-12.md`
(34 мёртвых `Speech.speak` сняты), `docs/audio-and-transition-wave-2026-11-10.md`
(slot1-3/uroven2-3/risovalkazakrita подключены).

ТЗ: инвентаризация озвучки (a) PremiumLockModal и всех вызовов showKidAlert про
видео/рекламу/подарок/закрытую игру, (b) кнопки 🎬 (+5 ⭐) в меню, (c) сверка с
ACTION_AUDIO, (d) live-прогон dist (headless Chrome/CDP с инструментацией
speechSynthesis и decodeAudioData/AudioBufferSourceNode).

---

## 1. Сводка

| Метрика | Значение |
|---|---|
| Вызовы `showKidAlert` в скоупе (модалки/видео/подарок/закрытая игра) | **17** (PremiumLockModal 8, index 5, trophies 4) |
| Из них с `voiceKeys` → mp3 | **7** (все в PremiumLockModal) |
| Из них TTS (`KidAlertHost.tsx:47`, rate 0.85) | **10** |
| Из них тишина | **0** (диалоги озвучиваются всегда: mp3 или TTS) |
| PremiumLockModal, открытие модалки | mp3 по названию игры, **5/5 премиум-игр покрыты** (`PREMIUM_LOCK_VOICE`) |
| Кнопка 🎬 (+5 ⭐), меню index | success → TTS; недоступна/не досмотрено → TTS; кулдаун — тишина (кнопка disabled, модалка «подожди» убрана владельцем 2026-11-11) |
| Streak-модалка «С возвращением!» (index) | **полная тишина** — ни TTS, ни mp3 (5 текстовых фрагментов) |
| **Сюрприз аудита** | в `assets/audio/actions/` лежат **7 записанных, но не подключённых mp3**, которые закрывают большинство TTS-диалогов этой волны (см. §4) |

Главный вывод: **писать почти ничего не нужно** — записи владельца уже на диске,
их нужно только подключить (ключи в `ACTION_AUDIO`/`ACTION_DURATIONS_MS` +
`voiceKeys` в вызовах). Единственная потенциально новая запись — «Отдать 30 ⭐?».

---

## 2. Инвентаризация (таблица)

Колонка «Сейчас»: live — подтверждено прогоном dist (§5); иначе по коду.

| # | Где | Тип | Текст (шаблон) | Сейчас | Нужно |
|---|---|---|---|---|---|
| 1 | PremiumLockModal.tsx:80–93 (useEffect) | premium-modal | «X закрыта. Открой за звёзды или посмотри видео.» | **mp3** по `PREMIUM_LOCK_VOICE[gameId]` — live: `premiumzakryta3vryad` 4.56 с (1) | — |
| 2 | PremiumLockModal.tsx:103 (handleUnlockWithStars) | alert | `Отдать 30 ⭐?` / `«${gameTitle}» откроется на 3 дня.` | **TTS** — live: «Отдать 30 ⭐?. «3 в ряд» откроется на 3 дня.» | mp3 `otdat30zvezd` — число 30 = константа `STAR_UNLOCK_COST`; хвост с названием игры можно оставить визуальным (2) |
| 3 | PremiumLockModal.tsx:123 (unlockWithStars → success) | alert | `🎉 Игра открыта!` / `«X» доступна на 3 дня. Играй с удовольствием!` | **mp3** `igraotkruta` — live: 1.60 с; хвост только визуально (комментарий в коде — осознанно) | — |
| 4 | PremiumLockModal.tsx:132 (not_enough_stars) | alert | `Мало звёзд` / `Нужно 30 ⭐, у тебя ${currentStars}. Играй в другие игры или посмотри видео…` | **mp3** `malozvezd` + `igraivdrugieigriiliposmotrivideo` (числа визуально) | — (live недостижим: кнопка disabled при нехватке, ветка-страховка от гонки) |
| 5 | PremiumLockModal.tsx:141 и :195 (unlock error) | alert | `Ошибка` / `Не удалось открыть игру` | **mp3** `oshibakaneudalosotkritigru` | — (штатно не воспроизводится; live не проверен) |
| 6 | PremiumLockModal.tsx:164 (handleWatchAd → closed) | alert | `Видео не досмотрено` / `Чтобы открыть игру, посмотри видео до конца.` | **mp3** `vidionedosmotreno` | — (live не проверен — тот же wiring, что строка 920 index, проверена) |
| 7 | PremiumLockModal.tsx:171 (handleWatchAd → unavailable) | alert | `Реклама недоступна` / `Попробуй позже или открой игру за звёзды.` | **mp3** `reklamanedostupnapoprobuypozzhe`; хвост «или открой за звёзды» визуально (осознанно) | — |
| 8 | PremiumLockModal.tsx:188 (unlockGameWithAd → success) | alert | `🎉 Игра открыта!` / `«X» доступна на 1 день…` | **mp3** `igraotkruta` | — |
| 9 | PremiumLockModal.tsx:209–212 (subtitle) | premium-modal | `«X» — премиум-игра. Открой её на время — выбери способ:` | **тишина (текст)** — mp3 фразы №1 уже произносит то же самое полностью | — |
| 10 | index.tsx:884 (handleDoubleStreakReward → closed) | alert | `Видео не досмотрено` / `Посмотри видео до конца, чтобы удвоить награду.` | **TTS** (live не проверен; ветка достижима только под SDK Яндекса) | **подключить сироту** `vidioneudosmotrenoudvoitnagradu` (на диске!) |
| 11 | index.tsx:886 (handleDoubleStreakReward → unavailable) | alert | `Реклама недоступна` / `Попробуй позже.` | **TTS** | **подключить существующий** `reklamanedostupnapoprobuypozzhe` (ключ в ACTION_AUDIO уже есть) |
| 12 | index.tsx:920 (handleAdReward → closed) | alert | `Видео не досмотрено` / `Посмотри видео до конца, чтобы получить награду.` | **TTS** — live: «Видео не досмотрено. Посмотри видео до конца, чтобы получить награду.» | **подключить сироту** `vidioneudosmotrenopoluchitnagradu` (на диске!) |
| 13 | index.tsx:922 (handleAdReward → unavailable) | alert | `Реклама недоступна` / `Попробуй позже.` | **TTS** | **подключить существующий** `reklamanedostupnapoprobuypozzhe` |
| 14 | index.tsx:941 (handleAdReward → награда) | alert | `+${STAR_REWARD_VALUE} ⭐` / `Отлично! Теперь у тебя ${newTotal} звёзд.` | **TTS** — live: «+5 ⭐. Отлично! Теперь у тебя 6 звёзд.» | динамика числа → оставить TTS, либо решение владельца (§7-Q3) |
| 15 | index.tsx:906–913 (кулдаун, ветка-страховка) | inline | (модалка «⏳ Немного подожди» убрана владельцем 2026-11-11) | тишина, state синхронизируется молча | — (кнопка disabled — тап не доходит) |
| 16 | index.tsx:1564–1631 (streak-модалка) | dynamic | `С возвращением!` / `${streakModal.streak} ${declOfDays…} подряд!` / `+${N} ⭐` / `Посмотреть — получить +${N*2} ⭐` / `Забрать +${N} ⭐` | **полная тишина** — модалка не озвучивается вовсе (ни TTS, ни mp3) | вопрос владельцу (§7-Q4) |
| 17 | trophies.tsx:175 (подарок уже взят) | alert | `🎁 Уже получено` / `Возвращайся завтра за новым подарком!` | **TTS** | **подключить сироту** `podarokuzePoluchenovozvrashchaisya` (на диске!) |
| 18 | trophies.tsx:185 (handleDailyGift → closed) | alert | `Видео не досмотрено` / `Посмотри видео до конца, чтобы получить подарок.` | **TTS** | **подключить сироту** `vidioneudosmotrenopoluchitpodarok` (на диске!) |
| 19 | trophies.tsx:187 (handleDailyGift → unavailable) | alert | `Реклама недоступна` / `Попробуй позже.` | **TTS** | **подключить существующий** `reklamanedostupnapoprobuypozzhe` |
| 20 | trophies.tsx:203 (подарок получен) | alert | `+${DAILY_GIFT_VALUE} ⭐` / `Подарок получен! Теперь у тебя ${newTotal} звёзд.` | **TTS** | **подключить сироту** `podarokpoluchen` (на диске; число «3 ⭐» и итог остаются визуальными) |
| 21 | index.tsx:1285–1289 (a11y кнопки 🎬) | a11y | `Посмотреть видео, получить 5 звёзд` / `Кнопка видео недоступна, следующая награда через …` | не озвучивается (метка для скринридера) | — |

Премиум-игры (закрыты): `match3` (`premiumzakryta3vryad`), `memory`
(`premiumzakrytamemori`), `build-word` (`premiumzakrytasoberislovo`),
`missing-letter` (`premiumzakrytabukvapoteryalas`), `trace-letter`
(`risovalkazakrita`) — карта `PREMIUM_LOCK_VOICE` (PremiumLockModal.tsx:49–55),
все 5 записей на диске, все 5 в ACTION_AUDIO. Единственная точка вызова
модалки — `index.tsx:1554` (открывается из `handleGamePress`, index.tsx:805–813).

---

## 3. Список фраз на запись (P1) — запрос владельцу

Новых записей нужно максимум **одна**; остальное — подключение уже записанного (§4).

| # | Имя файла (предложение) | Текст | Где используется | voiceKey |
|---|---|---|---|---|
| P1-1 | `otdat30zvezd.mp3` | «Отдать тридцать звёзд?» | PremiumLockModal.tsx:103 — подтверждение траты перед списанием 30 ⭐ | `voiceKeys: ['otdat30zvezd']`; хвост «X откроется на 3 дня» остаётся визуальным |

Альтернатива P1-1 — оставить TTS: фраза короткая, но динамична только в
visual-части; число 30 зафиксировано константой, так что запись возможна.
Если владелец хочет озвучить и хвост — вторым файлом (например,
`otkroetsyanatriDnya`), склейка `playVoiceSequence` поддерживает 2 шага.

---

## 4. Сироты в assets/audio/actions/ (записаны, но не подключены)

Проверка: полный список файлов папки vs ключи ACTION_AUDIO vs вызовы
`playActionSound`/`playVoiceSequence`/`voiceKeys` по src/. Записей в папке —
127; в ACTION_AUDIO — 118 ключей.

### 4.1 Сироты, точно закрывающие TTS-диалоги этой волны (P1-приоритет)

| Файл на диске | Расшифровка фразы | Куда подключить |
|---|---|---|
| `vidioneudosmotrenopoluchitnagradu.mp3` | «Видео не досмотрено… чтобы получить награду» | index.tsx:920 — `voiceKeys: ['vidioneudosmotrenopoluchitnagradu']` |
| `vidioneudosmotrenoudvoitnagradu.mp3` | «Видео не досмотрено… чтобы удвоить награду» | index.tsx:884 — `voiceKeys: ['vidioneudosmotrenoudvoitnagradu']` |
| `vidioneudosmotrenopoluchitpodarok.mp3` | «Видео не досмотрено… чтобы получить подарок» | trophies.tsx:185 — `voiceKeys: ['vidioneudosmotrenopoluchitpodarok']` |
| `podarokpoluchen.mp3` | «Подарок получен» | trophies.tsx:203 — `voiceKeys: ['podarokpoluchen']` (итог «у тебя N звёзд» визуально) |
| `podarokuzePoluchenovozvrashchaisya.mp3` | «Подарок уже получен, возвращайся» | trophies.tsx:175 — `voiceKeys: ['podarokuzePoluchenovozvrashchaisya']` |
| `reklamanedostupnapoprobuypozzhe` | «Реклама недоступна, попробуй позже» | не сирота (в ACTION_AUDIO), но не подключён в 4 местах: index.tsx:886, :922, trophies.tsx:187 (в PremiumLockModal:171 подключён) |

Проверено: ни один из этих файлов не упоминается в src/ (grep по всем
*.ts/*.tsx — 0 вызовов). Транслит «видионеу» (с «у») — так файлы назвал
владелец; wired-файл этой же семьи называется `vidionedosmotreno.mp3` (без «у»)
— при добавлении ключей копировать имена файлов символ-в-символ.

### 4.2 Сироты вне точных совпадений (решение владельца)

| Файл | Вероятная фраза | Комментарий |
|---|---|---|
| `etaigrazakryta.mp3` | «Эта игра закрыта» | кандидат на универсальную фразу PremiumLockModal для игр без своей записи (сейчас все 5 премиум-игр покрыты — играть некому; задел на будущие премиум-игры) |
| `soberimozayky.mp3` | «Собери мозаику» | mosaic использует `soberikartinku` (mosaic.tsx:641); дубль? |
| `nevernopoprobuyshcheraz.mp3` | «Неверно, попробуй ещё раз» | вызовов нет; в экранах похожие роли играют `netak`, `poprobuiwshe` |
| `nazad.mp3` | «Назад» | известный остаток — ключ убран ранее (комментарий actionAudio.ts:27), файл оставлен на диске |
| `premiumzakrytaobvedibukvu.mp3` | «Обведи буква закрыта» | известный остаток — заменён на `risovalkazakrita` 2026-11-10, файл оставлен на случай отката (комментарий actionAudio.ts:121–122) |

### 4.3 Код-сироты (ключ в ACTION_AUDIO, вызовов нет)

Проверено Select-String по всем src/*.ts(x), включая динамические шаблоны:

- `naidibukvu` — объявление «Найди букву» убрано из GAME_VOICE_KEY волной
  game v2 2026-11-17 (задание озвучивает сам экран; отчёт game-wave2) — ключ
  остался в ACTION_AUDIO, вызовов больше нет. НЕ удалять молча.
- `najminakartinu`, `kotsielbukvu`, `molodeceto`, `coberislovo`,
  `otlichnotypoluchaeshzvezdu` — вызовов не найдено ни одной формой (в т.ч.
  без кавычек). Прежде чем удалять — сверка с владельцем (вне скоупа).
- ЛОЖНЫЕ сироты (используются динамически, не трогать): `slot1`–`slot3`
  (`slot${slotIndex+1}`, build-word.tsx:758–761), `uroven2`/`uroven3`
  (`uroven${…}`, snake.tsx:1030).

---

## 5. Live-прогон

Сборка: `dist/` (index.html от 2026-11-17 13:03) + статик-серверы
`127.0.0.1:8099–8102` + headless Chrome (CDP, `--headless=new`, mute-audio —
декод mp3 и события работают, вывод глушится). Инструментация через
`Page.addScriptToEvaluateOnNewDocument` во всех фреймах:
`speechSynthesis.speak/cancel` (текст/rate/pitch), `fetch` аудиофайлов,
`AudioContext.decodeAudioData` (тег буфера → URL),
`AudioBufferSourceNode.start` (URL + длительность). Сценарии задаются сидом
localStorage (`@alphabet_stars`, `@alphabet_game_unlocks`,
`@alphabet_streak` на сегодня — чтобы не блокировала модалка «С возвращением!»).

| Сценарий | Действие | Экран (innerText) | Звук (инструментированный лог) |
|---|---|---|---|
| S1 premium: открытие | тап «Играем» → карточка «3 в ряд 🔒» | модалка «Игра закрыта / «3 в ряд» — премиум-игра…» + «⭐ Открыть за 30 ⭐» + «🎬 Посмотреть видео» + «Позже» | `click` SFX → **mp3 `premiumzakryta3vryad` 4.56 с** (канал action). TTS нет |
| S1 premium: подтверждение | тап «Открыть за 30 ⭐» | alert «Отдать 30 ⭐? / «3 в ряд» откроется на 3 дня.» + «Отмена / Открыть» | `tts-cancel` ×2 → **TTS** «Отдать 30 ⭐?. «3 в ряд» откроется на 3 дня.» rate 0.85, pitch 1 |
| S1 premium: открыта | тап «Открыть» | ⭐ 100→**70**, alert «🎉 Игра открыта! / «3 в ряд» доступна на 3 дня…» | **mp3 `igraotkruta` 1.60 с**; хвост «доступна на 3 дня» только визуально |
| S2 🎬 → успех (вне Яндекса: заглушка) | тап 🎬 | ⭐ 1→**6**, бейдж кулдауна «⏳ 58с», alert «+5 ⭐ / Отлично! Теперь у тебя 6 звёзд.» | **TTS** «+5 ⭐. Отлично! Теперь у тебя 6 звёзд.» rate 0.85 |
| S3 🎬 → недоступна (стаб `window.YaGames` без SDK → `unavailable`) | тап 🎬 | alert «Реклама недоступна / Попробуй позже.» | **TTS** «Реклама недоступна. Попробуй позже.» |
| S4 🎬 → не досмотрено (iframe-харнесс = `window.parent !== window` + стаб SDK, `onClose(false)` через 500 мс) | тап 🎬 | alert «Видео не досмотрено / Посмотри видео до конца, чтобы получить награду.» | `tts-cancel` → **TTS** «Видео не досмотрено. Посмотри видео до конца, чтобы получить награду.» rate 0.85; стаб-лог консоли: SDK инициализирован, Game Ready отправлен |

Наблюдения прогона:

- Формулировка TTS-склейки `«Отдать 30 ⭐?. …»` — точка+знак вопроса из
  конкатенации `${title}. ${message}` (KidAlertHost.tsx:47); сам шаблон в коде
  — «Отдать 30 ⭐?».
- Фоновая музыка `music_01` (90 с) играет поверх меню в каждом сценарии; голоса
  её не глушат (каналы независимы) — вне скоупа, отмечено как есть.
- Консоль: `Видео не загрузилось (player error)` + `NotSupportedError` —
  декоративное видео меню, к аудиту озвучки не относится.
- **Артефакт автоматизации:** доверенные CDP-клики (`Input.dispatchMouseEvent`)
  нажимали категории/карточки/кнопки модалок, но не нажимали 🎬 (PressButton в
  «дышащей» Animated-обёртке) — сработал только JS-диспатч
  `pointerdown/pointerup/click`. На живых пользователей не влияет (нет данных
  об обратном), но автоматике этот компонент нужен через JS-диспатч. Код не
  менялся; причина не установлена — вне скоупа.

---

## 6. Не проверено

- Натив (Android-сборка) — весь прогон на react-native-web.
- Реальный iframe Яндекс Игр — вместо SDK стаб с управляемыми колбэками;
  TTS/mp3-логика внутри приложения та же, но поведение платформы
  (тишина под роликом, `game_api_pause`) — не проверялось.
- **Слух** — инструментация фиксирует факты «что вызывается», тембр/скорость
  записей на слух не проверены (политика приёмки — за владельцем).
- Реальный тач, reduceMotion вживую.
- «Мало звёзд» live — кнопка «Открыть за 30 ⭐» disabled при нехватке; ветка
  алерта достижима только гонкой.
- Путь PremiumLockModal «Посмотреть видео» (closed/unavailable) live — не
  прогонялся отдельно; wiring (`voiceKeys`) идентичен проверенным веткам 🎬.
- trophies-подарок live — инвентаризация по коду (диалоги #17–20).
- Скриншоты — окно occluded (headless).

---

## 7. Открытые вопросы (решает владелец)

1. **Подключение сирот §4.1 (P1):** +5 ключей в `ACTION_AUDIO` и
   `ACTION_DURATIONS_MS` (ffprobe!) + `voiceKeys` в 6 вызовах
   (index.tsx:884/:920, trophies.tsx:175/:185/:203) + `reklamanedostupnapoprobuypozzhe`
   в 3 вызова (index.tsx:886/:922, trophies.tsx:187). Делается ли в одной волне?
2. **«Отдать 30 ⭐?» (P1-1):** писать ли запись `otdat30zvezd` (число —
   константа 30), или оставить TTS? Если писать — озвучивается ли хвост
   «X откроется на 3 дня» (вторым файлом) или остаётся визуальным?
3. **Наградные алерты «+N ⭐ … Теперь у тебя N звёзд»** (index.tsx:941,
   trophies.tsx:203): оставить TTS (динамика числа) или перейти на записи
   (`podarokpoluchen` для подарка уже записан; для +5 ⭐ записи-сироты нет —
   либо TTS, либо новая запись «Отлично! Теперь у тебя …» без числа)?
4. **Streak-модалка «С возвращением!»** — сейчас молчит полностью. Озвучивать
   (какой объём: заголовок? «+N ⭐»?) или оставить тишиной?
5. **Сироты §4.2** (`etaigrazakryta`, `soberimozayky`, `nevernopoprobuyshcheraz`)
   — записаны, но точек подключения нет: держать на диске (как `nazad`),
   искать им места, или удалить?
6. **Код-сироты §4.3** (`naidibukvu` и 5 других) — чистка ACTION_AUDIO отдельной
   волной (после сверки с владельцем); `naidibukvu` — прямое следствие волны
   game v2.
7. **Дубли «Реклама недоступна»:** в PremiumLockModal запись говорит
   «Реклама недоступна, попробуй позже», а visual-хвост «или открой игру за
   звёзды» остаётся немым. В меню/подарке тот же ключ покроет фразу целиком.
   Единый ли текст нужен во всех трёх местах?

---

## 8. Статус репозитория

**git status в начале аудита** (до захода параллельной сессии):

```
 M src/data/menuGames.ts
 M src/utils/imagePrefetch.ts
 M src/utils/mediaPreloader.test.ts
 M src/utils/mediaPreloader.ts
?? assets/videos/forLive/sentenses/
?? dist-trophies/
```

**git status в конце аудита:**

```
 M PROJECT_STATE.md                      ← строка аудита (этот файл)
 M docs/INDEX.md                         ← строка аудита
 M public/manifest.webmanifest           ← НЕ аудит: параллельная сессия (иконки/favicon)
 M src/app/+html.tsx                     ← НЕ аудит: параллельная сессия
 M src/app/trophies.tsx                  ← НЕ аудит: параллельная сессия (topBar, строки 216+)
?? docs/voice-audit-modals-video-2026-11-17.md  ← этот отчёт
?? assets/images/apple-touch-icon.png … icon-maskable-512.png  ← НЕ аудит
?? public/apple-touch-icon.png … icon-maskable-512.png         ← НЕ аудит
?? assets/videos/forLive/sentenses/      ← было до аудита
?? dist-trophies/                        ← было до аудита
```

За время аудита параллельная сессия сделала коммит `5e91e0f` (zaitsev-cubes
disco) и вела незакоммиченную работу (иконки веб-манифеста, topBar trophies).
Правки trophies.tsx начинаются со строки 216 — номера строк диалогов подарка
(151/175/185/187/203), на которые ссылается отчёт, не сместились; файлы скоупа
(index.tsx, PremiumLockModal.tsx, KidAlertHost.tsx, kidAlert.ts, actionAudio.ts,
premium.ts) параллельной сессией не менялись. Незакоммиченные правки владельца
и параллельной сессии не тронуты. Временные артефакты прогона (статик-серверы,
headless-профили Chrome, `dist/harness.html`) удалены после прогона — в коммит
не попадают.
