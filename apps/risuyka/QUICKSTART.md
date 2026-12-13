# 🚀 Быстрый старт — Рисуй-ка

## Запуск

```bash
cd apps/risuyka
npm install
npm run dev
```

Открыть: **http://localhost:3000/risuika/**

Сервер не нужен: приложение целиком статическое, все данные — в браузере.

## Что можно попробовать сразу

| Режим | Проверка |
|---|---|
| 🎨 Котёнок рисует | Дождаться анимации → выбрать слово → получить звёзды |
| 👨‍👩‍👧 Семейный Крокодил | «Показать слово» → «Скрыть и начать рисовать» → нарисовать → «Угадали! +1» |
| ✍️ Одной линией | Провести линию → попробовать ещё одну (не даст) → «Готово» |
| 🫥 Невидимые чернила | Рисовать вслепую по лапкам → «Готово — проявить» |
| 🖍️ Дорисуй за Котёнком | Дорисовать заготовку → «Готово» → «Сохранить рисунок» (PNG) |
| 🔍 Угадай по 3 деталям | Открывать карточки по одной → угадать по 4 вариантам |

## Команды

```bash
npm run dev        # Vite dev-сервер (http://localhost:3000/risuika/)
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production-сборка в client/dist
npm run build:deploy  # сборка + копирование в ../../dist/risuika/
```

> На этой машине используйте `npm.cmd` / `npx.cmd`.

## Структура

```
apps/risuyka/
├── client/
│   ├── src/
│   │   ├── canvas/      # DrawingEngine
│   │   ├── components/  # Canvas/ и UI/
│   │   ├── data/        # рисунки Котёнка и слова
│   │   ├── games/       # шесть режимов
│   │   ├── pages/       # HomePage, GamePage
│   │   ├── store/       # Zustand
│   │   ├── utils/       # тема, прогресс, звёзды
│   │   └── styles/      # globals.css
│   └── package.json
├── scripts/             # prepare-deploy.js
└── package.json         # workspaces: ["client"]
```

## Деплой

```bash
npm run build:deploy
```

`client/dist` копируется в `dist/risuika/` основного проекта.
Nginx (или любой статик-сервер) раздаёт `/risuika/` и отдаёт
`/risuika/index.html` на неизвестные пути внутри подкаталога.

## Документация

- [Архитектура](./ARCHITECTURE.md)
- [Статус](./STATUS.md)
- [План режимов](./PLAN.md)

---

**Приятного рисования!** 🎨
