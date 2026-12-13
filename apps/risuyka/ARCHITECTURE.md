# 🎨 Рисуй-ка — Архитектура проекта

Онлайн-рисовалка для детей, вдохновлённая Драварией, но улучшенная стилистически и производительнее.

**Расположение:** `apps/risuyka/` внутри репозитория AlphabetKids  
**Адрес:** `game.bukwosha.ru/risuika`  
**Независимое приложение:** не зависит от Expo/React Native, работает по подпути основного сайта

---

## 🏗 Общая архитектура

```
risuyka/
├── client/          # Frontend — React + Vite + TypeScript
├── server/          # Backend — Node.js + WebSocket
├── shared/          # Общие типы и протокол (используют client + server)
└── package.json     # Root workspaces
```

**Monorepo** через npm/yarn workspaces — общие типы без дублирования.

---

## 📦 Технологический стек

### Frontend (client/)
| Технология | Зачем |
|---|---|
| **React 18** | UI-компоненты, хуки, экосистема |
| **Vite** | Быстрый dev-сервер и сборка |
| **TypeScript** | Типобезопасность (критично для мультиплеера) |
| **TailwindCSS** | Стилизация, адаптив, быстрый прототип |
| **Zustand** | Лёгкий стор (canvas state, game state, room state) |
| **HTML5 Canvas 2D** | Рисование (производительнее WebGL для 2D) |
| **React Router** | Роутинг: лобби → комната → игра |

### Backend (server/)
| Технология | Зачем |
|---|---|
| **Node.js + TypeScript** | Серверная логика |
| **ws** (или **Socket.IO**) | WebSocket-сервер |
| **Express** (опционально) | REST API для списка комнат, рейтингов |

### Shared
| Файл | Содержит |
|---|---|
| `types.ts` | Типы: Room, Player, Stroke, GameMode, Message... |
| `protocol.ts` | WebSocket-протокол: события клиент↔сервер |
| `constants.ts` | Лимиты, размеры холста, таймеры |

---

## 🎮 Три режима игры

### 1. Рисование и угадывание (Draw & Guess) — основной режим
```
[Лобби] → [Выбор слова] → [Художник рисует] → [Остальные угадывают] → [Очки] → [Новый раунд]
```
- Один игрок — художник (получает 3 слова на выбор)
- Остальные видят холст + длину слова (______а___)
- Угадали в чате → получают очки (быстрее = больше)
- Художник тоже получает очки за каждого угадавшего
- Раунд: 60–80 секунд
- Победитель — максимум очков за N раундов

### 2. Свободное рисование (Free Draw)
```
[Лобби] → [Общий холст] → [Все рисуют вместе] → [Чат + эмоции]
```
- Нет раундов, нет очков
- Все рисуют одновременно на общем холсте
- Чат для общения
- Можно сохранять результат (скриншот)
- Бесконечная сессия

### 3. Конкурс / Баттл (Contest)
```
[Лобби] → [Тема] → [Все рисуют] → [Голосование] → [Победитель]
```
- Объявляется тема ("Кот", "Дом", "Ракета")
- Все рисуют одновременно (каждый на своём мини-холсте)
- По таймеру — все работы показываются
- Голосование за лучшую (лайки/звёздочки)
- Победитель раунда

---

## 🖌 Инструменты рисования

| Инструмент | Описание |
|---|---|
| **Кисть** | Основной инструмент, размер 1–30px |
| **Ластик** | Стирает (размер как у кисти) |
| **Заливка** | Flood fill — залить замкнутую область |
| **Линия** | Прямая линия (drag) |
| **Круг/Овал** | Drag для размера |
| **Прямоугольник** | Drag для размера |
| **Текст** | Ввод текста на холсте |
| **Пипетка** | Взять цвет с холста |
| **Очистить холст** | Для художника (в Draw & Guess) |

### Общие:
- **Палитра** — 24–36 цветов + кастомный (color picker)
- **Размер кисти** — слайдер 1–30
- **Undo/Redo** — до 20 шагов (только у рисующего)
- **Прозрачность** — ползунок

---

## 🌐 Мультиплеер — синхронизация

### Что передаём по WebSocket:

```typescript
// Не передаём каждый пиксель! Передаём ШТРИХИ (strokes)
interface Stroke {
  tool: 'brush' | 'eraser' | 'line' | 'rect' | 'circle' | 'fill' | 'text';
  color: string;        // #RRGGBB
  size: number;         // 1-30
  opacity: number;      // 0-1
  points: Point[];      // [{x, y, pressure?}] — для кисти/ластика
  start?: Point;        // для фигур
  end?: Point;          // для фигур
  text?: string;        // для текста
  position?: Point;     // для текста/заливки
}
```

### Оптимизации производительности:

1. **Оптимистичный рендеринг** — рисуем локально сразу, не ждём сервер
2. **Throttling** — отправляем точки не чаще 30 раз/сек (каждый ~33мс)
3. **Batching** — несколько точек в одном сообщении
4. **Сжатие координат** — относительные координаты (delta), целые числа
5. **Кэширование фона** — если фон не меняется, не перерисовываем
6. **Offscreen canvas** — для других игроков рисуем в offscreen, потом blit
7. **requestAnimationFrame** — отрисовка синхронизирована с монитором

### Синхронизация при подключении:
- Новый игрок получает **полный снапшот** холста (ImageData или массив штрихов)
- Далее — только инкрементальные штрихи

---

## 🏠 Комнаты (Rooms)

### Структура:
```typescript
interface Room {
  id: string;
  name: string;
  mode: 'draw-and-guess' | 'free-draw' | 'contest';
  host: string;          // ID создателя
  players: Player[];
  maxPlayers: number;    // 2-12
  state: 'waiting' | 'playing' | 'voting' | 'finished';
  settings: RoomSettings;
}

interface RoomSettings {
  roundTime: number;     // 60, 80, 100 сек
  maxRounds: number;     // 3, 5, 7
  canvasWidth: number;   // 800
  canvasHeight: number;  // 600
  childFriendly: boolean; // Модерация контента?
}
```

### Лобби:
- Список открытых комнат
- Создание своей (имя, режим, настройки)
- Быстрое подключение (рандомная комната)
- Приватные комнаты (по коду/ссылке)

---

## 🔐 Детская безопасность

1. **Фильтр нецензурной лексики** в чате (список запрещённых слов)
2. **Модерация никнеймов** — без оскорблений
3. **Нельзя отправлять изображения** (только рисунки внутри игры)
4. **Ограниченный чат** — можно сделать быстрые фразы ("Класс!", "Молодец!", "Что это?")
5. **Антиспам** — лимит сообщений в секунду
6. **Кик/бан** — хост может удалить игрока из комнаты

---

## 📡 WebSocket-протокол

### Клиент → Сервер:
```
// Комнаты
JOIN_ROOM        { roomId }
CREATE_ROOM      { name, mode, settings }
LEAVE_ROOM       {}
LIST_ROOMS       {}

// Игра
START_GAME       {}
CHOOSE_WORD      { wordIndex }
SUBMIT_GUESS     { word }
SUBMIT_STROKE    { stroke: Stroke }
SUBMIT_VOTE      { playerId }
CLEAR_CANVAS     {}

// Чат
SEND_CHAT        { message }
SEND_EMOTE       { emoteId }

// Canvas sync (Free Draw)
SUBMIT_UNDO      {}
REQUEST_SNAPSHOT {}
```

### Сервер → Клиент:
```
// Комнаты
ROOM_LIST        { rooms: Room[] }
ROOM_JOINED      { room: Room }
ROOM_UPDATED     { room: Room }
PLAYER_JOINED    { player: Player }
PLAYER_LEFT      { playerId }

// Игра
GAME_STARTED     { round, drawerId, word }
WORD_CHOICES     { words: string[] }      // для художника
WORD_REVEALED    { word }
GUESS_RESULT     { playerId, correct, points }
ROUND_ENDED      { scores, nextDrawer }
GAME_ENDED       { finalScores }

// Canvas sync
STROKE_RECEIVED  { stroke: Stroke, playerId }
CANVAS_CLEARED   {}
SNAPSHOT         { imageData / strokes[] }

// Чат
CHAT_MESSAGE     { playerId, message, timestamp }
EMOTE            { playerId, emoteId }

// Система
ERROR            { code, message }
KICKED           { reason }
```

---

## 🎨 Стилистика (улучшенная, детская)

### Палитра:
- Яркие, но не кислотные цвета
- Округлённые элементы (border-radius)
- Мягкие тени
- Крупные кнопки (для детей)

### Анимации:
- Плавные переходы между экранами
- Конфетти при победе
- Подпрыгивающие эмодзи
- Пульсация при обратном отсчёте

### Шрифты:
- Округлый, детский шрифт (Comfortaa, Baloo, Nunito)
- Крупные размеры (min 16px)

### Адаптивность:
- Desktop-first (основной сценарий)
- Планшет (адаптированная вёрстка)
- Мобильный (упрощённый UI)

---

## 📁 Структура проекта (детально)

```
risuyka/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Canvas/
│   │   │   │   ├── DrawingCanvas.tsx      # Основной холст
│   │   │   │   ├── Toolbar.tsx            # Панель инструментов
│   │   │   │   ├── ColorPicker.tsx        # Выбор цвета
│   │   │   │   ├── BrushSizePicker.tsx    # Размер кисти
│   │   │   │   └── RemoteCursors.tsx      # Курсоры других игроков
│   │   │   ├── Game/
│   │   │   │   ├── Lobby.tsx              # Список комнат
│   │   │   │   ├── CreateRoom.tsx         # Создание комнаты
│   │   │   │   ├── GameRoom.tsx           # Игровая комната
│   │   │   │   ├── GuessInput.tsx         # Поле угадывания
│   │   │   │   ├── WordChooser.tsx        # Выбор слова (художник)
│   │   │   │   ├── Scoreboard.tsx         # Таблица очков
│   │   │   │   ├── Timer.tsx              # Таймер раунда
│   │   │   │   └── VotingPanel.tsx        # Голосование (Contest)
│   │   │   └── UI/
│   │   │       ├── Button.tsx
│   │   │       ├── Modal.tsx
│   │   │       ├── Chat.tsx
│   │   │       └── NicknameInput.tsx
│   │   ├── canvas/
│   │   │   ├── DrawingEngine.ts           # Ядро рисования
│   │   │   ├── tools/
│   │   │   │   ├── Brush.ts
│   │   │   │   ├── Eraser.ts
│   │   │   │   ├── FillBucket.ts
│   │   │   │   ├── Line.ts
│   │   │   │   ├── Rectangle.ts
│   │   │   │   ├── Circle.ts
│   │   │   │   └── Text.ts
│   │   │   ├── history.ts                 # Undo/Redo
│   │   │   └── renderQueue.ts             # Очередь отрисовки
│   │   ├── game/
│   │   │   ├── gameModes.ts
│   │   │   ├── DrawAndGuessGame.ts
│   │   │   ├── FreeDrawGame.ts
│   │   │   └── ContestGame.ts
│   │   ├── network/
│   │   │   ├── socket.ts                  # WebSocket клиент
│   │   │   └── protocol.ts
│   │   ├── store/
│   │   │   ├── useCanvasStore.ts          # Состояние холста
│   │   │   ├── useGameStore.ts            # Состояние игры
│   │   │   ├── useRoomStore.ts            # Состояние комнаты
│   │   │   └── useChatStore.ts            # Чат
│   │   ├── hooks/
│   │   │   ├── useDrawing.ts
│   │   │   ├── useWebSocket.ts
│   │   │   ├── useGame.ts
│   │   │   └── useCanvasResize.ts
│   │   ├── utils/
│   │   │   ├── strokeCompressor.ts        # Сжатие штрихов
│   │   │   ├── wordList.ts                # Слова для игры
│   │   │   ├── profanityFilter.ts         # Фильтр мата
│   │   │   └── nicknameValidator.ts
│   │   ├── pages/
│   │   │   ├── HomePage.tsx               # Главная
│   │   │   ├── LobbyPage.tsx              # Лобби
│   │   │   └── GamePage.tsx               # Игра
│   │   ├── styles/
│   │   │   └── globals.css
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/
│   │   ├── favicon.ico
│   │   └── assets/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── tsconfig.json
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── index.ts                       # Точка входа
│   │   ├── rooms/
│   │   │   ├── RoomManager.ts             # Управление комнатами
│   │   │   └── Room.ts                    # Класс комнаты
│   │   ├── game/
│   │   │   ├── GameEngine.ts              # Серверная логика
│   │   │   ├── DrawAndGuessGame.ts
│   │   │   ├── FreeDrawGame.ts
│   │   │   └── ContestGame.ts
│   │   ├── network/
│   │   │   ├── WebSocketServer.ts
│   │   │   └── messageHandler.ts
│   │   └── utils/
│   │       ├── wordList.ts
│   │       ├── scoring.ts
│   │       └── profanityFilter.ts
│   ├── tsconfig.json
│   └── package.json
│
├── shared/
│   ├── types.ts                           # Все типы
│   ├── protocol.ts                        # Протокол WebSocket
│   └── constants.ts                       # Константы
│
├── package.json                           # Root (workspaces)
├── README.md
├── .gitignore
└── docs/
    └── ARCHITECTURE.md                    # Этот файл
```

---

## 🚀 План разработки (фазы)

### Фаза 1: Основа (1–2 недели)
- [ ] Настроить monorepo (workspaces)
- [ ] Vite + React + TypeScript + Tailwind
- [ ] WebSocket сервер (базовый)
- [ ] Холст + кисть + ластик (один игрок, локально)
- [ ] Палитра цветов + размер кисти

### Фаза 2: Мультиплеер (2–3 недели)
- [ ] Комнаты (создание, вход, выход)
- [ ] Синхронизация штрихов через WebSocket
- [ ] Отображение курсоров других игроков
- [ ] Free Draw режим (все рисуют вместе)
- [ ] Чат

### Фаза 3: Draw & Guess (2–3 недели)
- [ ] Логика раундов (художник, угадывание)
- [ ] Выбор слова
- [ ] Подсчёт очков
- [ ] Таймер
- [ ] Таблица лидеров

### Фаза 4: Contest режим (1–2 недели)
- [ ] Логика конкурса
- [ ] Голосование
- [ ] Отображение результатов

### Фаза 5: Полировка (1–2 недели)
- [ ] Детская безопасность (фильтры)
- [ ] Анимации и эффекты
- [ ] Адаптивность (планшет, мобайл)
- [ ] Звуки (опционально)
- [ ] Оптимизация производительности

### Фаза 6: Деплой (1 неделя)
- [ ] Docker / PM2
- [ ] Nginx для статики + reverse proxy для WS
- [ ] SSL (Let's Encrypt)
- [ ] Мониторинг

---

## ⚡ Производительность — ключевые решения

1. **Canvas: не перерисовываем всё каждый кадр**
   - Фоновый canvas (статика) + рабочий canvas (текущий штрих)
   - При завершении штриха — merge в фоновый

2. **WebSocket: batching + throttling**
   - Отправка точек пачками каждые 33мс (30Hz)
   - Delta-кодирование координат (экономия ~40%)

3. **React: минимум ре-рендеров**
   - Canvas не в React-дереве (ref + imperative API)
   - Zustand selectors для точечных обновлений

4. **Сервер: без хранения состояния холста**
   - Хранит только штрихи текущего раунда
   - Snapshot генерируется по запросу

---

## 🔮 Будущие улучшения (после MVP)

- [ ] Сохранение рисунков (Local Storage / сервер)
- [ ] Галерея лучших работ
- [ ] Система уровней/достижений
- [ ] Кастомные кисти (звёздочки, сердечки)
- [ ] Стикеры/штампы
- [ ] Слои (продвинутый режим)
- [ ] Экспорт в PNG
- [ ] Пригласительные ссылки
- [ ] Рейтинг игроков
- [ ] Боты-художники (AI угадывание)

---

## 📋 Следующие шаги

1. ✅ Архитектура готова
2. → Создать структуру папок и настроить monorepo
3. → Реализовать базовый холст с кистью
4. → Подключить WebSocket
5. → Сделать Free Draw (минимальный мультиплеер)

---

**Готов начинать кодить? Скажи — и я создам файлы!**
