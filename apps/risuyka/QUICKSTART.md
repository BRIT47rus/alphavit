# 🚀 Быстрый старт — Рисуй-ка

## Установка и запуск

```bash
# Перейти в папку проекта
cd apps/risuyka

# Установить зависимости
npm install

# Запустить dev-серверы (клиент + сервер)
npm run dev
```

Открыть в браузере: **http://localhost:3000/risuika/**

## Что уже работает

✅ **Холст с инструментами:**
- 🖌️ Кисть (рисование)
- 🧽 Ластик (стирание)
- 📏 Линия
- ▭ Прямоугольник
- ○ Круг

✅ **Настройки:**
- 24 цвета + кастомный выбор
- Размер кисти 1-30px
- Прозрачность

✅ **Действия:**
- ↶ Отменить (Ctrl+Z)
- ↷ Повторить (Ctrl+Y)
- 🗑️ Очистить холст

✅ **Поддержка:**
- Мышь
- Тач (планшеты)
- Адаптивный дизайн

## Что дальше

### 1. Мультиплеер (следующий шаг)
- Подключение к WebSocket
- Синхронизация штрихов между игроками
- Чат
- Создание комнат

### 2. Режимы игры
- **Рисуй и угадывай** — один рисует, другие угадывают
- **Свободное рисование** — все рисуют вместе
- **Конкурс** — голосование за лучшую работу

## Структура проекта

```
apps/risuyka/
├── client/              # Frontend (React + Vite)
│   ├── src/
│   │   ├── canvas/      # DrawingEngine (ядро рисования)
│   │   ├── components/  # UI-компоненты
│   │   ├── store/       # Zustand (состояние)
│   │   ├── network/     # WebSocket клиент
│   │   └── pages/       # Страницы (Home, Lobby, Game)
│   └── package.json
├── server/              # Backend (Node.js + WebSocket)
│   ├── src/
│   │   ├── index.ts     # Точка входа
│   │   └── rooms/       # Управление комнатами
│   └── package.json
├── shared/              # Общие типы и константы
│   ├── types.ts         # Player, Room, Stroke...
│   ├── protocol.ts      # WebSocket сообщения
│   └── constants.ts     # Лимиты, размеры
└── package.json         # Workspaces
```

## Разработка

### Запустить только клиент:
```bash
npm run dev:client
```
Открыть: http://localhost:3000/risuika/

### Запустить только сервер:
```bash
npm run dev:server
```
WebSocket: ws://localhost:3001/ws

### Проверка типов:
```bash
npm run typecheck
```

## Деплой

```bash
# Собрать и скопировать в dist/risuika/
npm run build:deploy
```

Nginx должен раздавать:
- `/risuika/` → `dist/risuika/` (статика)
- `/risuika/ws` → `localhost:3001/ws` (WebSocket)

## Документация

- [Архитектура](./ARCHITECTURE.md) — полная архитектура
- [Статус](./STATUS.md) — что сделано и что дальше
- [Протокол](./shared/protocol.ts) — WebSocket сообщения

---

**Готово к мультиплееру!** 🎨
