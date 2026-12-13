# 🎨 Рисуй-ка

Онлайн-рисовалка для детей, часть проекта Буквоша.  
Адрес: **`game.bukwosha.ru/risuika`**

Вдохновлена Драварией, но улучшена стилистически и производительнее.

## 🚀 Возможности

### Три режима игры:
1. **🎭 Рисуй и угадывай** — один рисует, остальные угадывают слово
2. **🖌️ Свободное рисование** — все рисуют вместе на общем холсте
3. **🏆 Конкурс** — рисуй на тему, голосуй за лучшую работу

### Инструменты:
- Кисть (разные размеры и цвета)
- Ластик
- Заливка
- Фигуры (линия, круг, прямоугольник)
- Текст
- Undo/Redo

### Мультиплеер:
- Комнаты с друзьями
- Синхронизация в реальном времени
- Чат и эмодзи
- Детская безопасность

## 🛠 Технологии

- **Frontend:** React 18 + Vite + TypeScript + TailwindCSS
- **Backend:** Node.js + WebSocket (ws)
- **Рисование:** HTML5 Canvas 2D API
- **Стейт:** Zustand
- **Monorepo:** npm workspaces

## 📦 Структура

```
apps/risuyka/
├── client/          # Frontend (React + Vite)
├── server/          # Backend (Node.js + WebSocket)
├── shared/          # Общие типы и константы
├── scripts/         # Скрипты деплоя
├── docs/            # Документация
├── ARCHITECTURE.md  # Полная архитектура
└── package.json     # Workspaces (client + server + shared)
```

## 🏃 Разработка

```bash
cd apps/risuyka

# Установка зависимостей
npm install

# Запуск в режиме разработки
npm run dev          # Frontend + Backend
npm run dev:client   # Только Frontend: http://localhost:3000/risuika/
npm run dev:server   # Только Backend: ws://localhost:3001/ws
```

> В dev-режиме приложение доступно по `http://localhost:3000/risuika/` (через Vite proxy).

## 🚢 Деплой

### 1. Сборка клиента

```bash
cd apps/risuyka
npm run build:deploy
```

Это соберёт Vite-бандл и скопирует его в `dist/risuika/` (корень проекта AlphabetKids).

### 2. Запуск бэкенда

Бэкенд работает на отдельном порту (3001) как WebSocket-сервер.

```bash
# Production
cd apps/risuyka
npm run build:server
npm start

# Или через PM2
pm2 start apps/risuyka/server/dist/index.js --name risuyka-server --interpreter node
```

### 3. Nginx конфигурация

```nginx
server {
    server_name game.bukwosha.ru;
    root /path/to/AlphabetKids/dist;

    # Основная статика AlphabetKids
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Рисуй-ка — статика
    location /risuika/ {
        alias /path/to/AlphabetKids/dist/risuika/;
        try_files $uri $uri/ /risuika/index.html;
    }

    # Рисуй-ка — WebSocket
    location /risuika/ws {
        proxy_pass http://127.0.0.1:3001/ws;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400;
    }
}
```

### Полный цикл деплоя:

```bash
# 1. Собрать клиент и скопировать в dist/risuika/
cd apps/risuyka && npm run build:deploy

# 2. Пересобрать сервер
npm run build:server

# 3. Перезапустить бэкенд
pm2 restart risuyka-server

# 4. Nginx уже настроен — готово!
```

## 📚 Документация

- [Архитектура](./ARCHITECTURE.md) — полная архитектура проекта
- [Протокол WebSocket](./shared/protocol.ts) — все сообщения клиент↔сервер

## 🎯 План разработки

### Фаза 1: Основа ✅
- [x] Monorepo структура
- [x] Базовые типы и протокол
- [x] WebSocket сервер
- [x] Управление комнатами
- [ ] Холст + кисть (клиент)

### Фаза 2: Мультиплеер
- [ ] Синхронизация штрихов
- [ ] Free Draw режим
- [ ] Чат

### Фаза 3: Draw & Guess
- [ ] Логика раундов
- [ ] Выбор слова
- [ ] Подсчёт очков

### Фаза 4: Contest
- [ ] Логика конкурса
- [ ] Голосование

### Фаза 5: Полировка
- [ ] Анимации
- [ ] Звуки
- [ ] Оптимизация

## 🔗 Связь с AlphabetKids

- **Не зависит** от Expo/React Native — это чистый веб-проект
- **Не затрагивает** корневые `package.json` и `app.json` AlphabetKids
- Раздаётся по подпути `/risuika/` основного домена
- Имеет собственный бэкенд (WebSocket на порту 3001)
- Может работать независимо от основного приложения

## 📝 Лицензия

MIT

---

**Сделано с ❤️ для детей**
