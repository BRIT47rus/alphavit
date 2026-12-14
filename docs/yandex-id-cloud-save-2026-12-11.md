# Яндекс ID и облачный прогресс на сайте — 2026-12-11

## Цель и решения

- Добавить добровольный вход родителя через Яндекс ID на `bukwosha.ru` и синхронизировать игровой прогресс через собственный PHP/MySQL-бэкенд «Буквоши».
- Ребёнок может играть без входа; гостевой прогресс остаётся локальным.
- Область работы — прямой веб-сайт и верхнеуровневая игра `game.bukwosha.ru`. VK-сборка, VK Storage, облако Яндекс Игр и RuStore не переводятся на новый бэкенд.
- В OAuth запрашивается только `login:info`. Почта, телефон, дата рождения, портрет и профильное имя не нужны для сохранения; на нашем сервере сохраняется внутренний ключ аккаунта и игровой снимок.
- Не отправлять на бэкенд `@alphabet_subscription_*` и `@alphabet_vocab_custom` (локальные коды/почта подписки и пользовательский список слов).
- Если на устройстве и сервере разные сохранения, родитель выбирает, какое оставить. Переключение между разными Яндекс-аккаунтами также не должно молча смешивать их данные.

## Что подготовлено локально

### OAuth и backend

- `showcase/backend/auth/yandex/start.php` — OAuth authorization-code flow с `state` и PKCE S256; разрешённые возвраты только на сайт «Родителям» или в родительский экран игры.
- `showcase/backend/auth/yandex/callback.php` — обмен кода на сервере, запрос ID пользователя Яндекса, создание/поиск внутреннего аккаунта и HttpOnly-сессия. OAuth-токен не сохраняется.
- `showcase/backend/auth/status.php`, `progress.php`, `logout.php`, `delete.php` — состояние сессии, сохранение/чтение, выход и удаление аккаунта с серверным прогрессом.
- `showcase/backend/auth/schema.sql` — таблицы аккаунтов и снимков прогресса; используется существующая MySQL БД из серверного `/payment/config.php`.
- `showcase/backend/auth/config.example.php` — шаблон серверной OAuth-конфигурации. Реальный `config.php`, client secret и параметры БД не создавались и не коммитились.
- Сессия: `Secure`, `HttpOnly`, `SameSite=Lax`, cookie для `.bukwosha.ru`; API разрешает CORS только для `bukwosha.ru` и `game.bukwosha.ru`, POST защищён CSRF-токеном.
- `.github/workflows/deploy-showcase.yml` дополнен выгрузкой `showcase/backend/auth/` в `/www/bukwosha.ru/auth/`, исключая `config.php`, пример конфига и SQL-схему.
- Пошаговая серверная настройка: `showcase/backend/auth/README.md`.

### Клиент

- `src/utils/websiteAccount.ts` — сессия, OAuth-переход, progress API и logout/delete через HttpOnly-cookie; нет OAuth-токенов в AsyncStorage/localStorage.
- `src/utils/cloudSave.ts` — новый transport активен только на top-level `game.bukwosha.ru`, вне VK-сборки и вне iframe Яндекс Игр. Существующие VK/Yandex platform transports сохранены.
- При первом подключении/смене аккаунта сравниваются локальное и серверное сохранения; конфликт хранится локально до выбора родителя. Отключение аккаунта не стирает локальный прогресс; удаление аккаунта удаляет серверный снимок.
- Вход добавлен в `/roditelyam/` и в закрытую родительскую зону прямой веб-игры. Профильные данные Яндекса в UI не показываются.
- Обновлены `/privacy/`, тексты `/roditelyam/` и `PROJECT_STATE.md`.

## Проверки

- `npm.cmd run build` из `showcase/` — **Проверки: OK**.
- `php -l` для всех новых PHP-файлов — без синтаксических ошибок.
- PHP smoke-проверка sanitizer подтвердила, что код/почта подписки и custom word list исключаются из серверного снимка.
- `src/utils/cloudSave.test.ts` — **6/6**.
- ESLint изменённых TypeScript-файлов — без замечаний.
- `npx.cmd tsc --noEmit --pretty false` — 13 существующих ошибок типов в `laberint-game/` (маршруты `/maze`, `/menu`, `/maze-run`); ошибок в изменённых файлах нет.

## Блокеры перед включением

1. **Client secret был вставлен владельцем в чат; значение в этом отчёте не записывается. Считать старый секрет скомпрометированным и перевыпустить в Яндекс OAuth до любого использования. Новый secret никому не отправлять и не класть во frontend или git.**
2. На хостинге создать `/www/bukwosha.ru/auth/config.php` по `config.example.php`, используя новый secret и существующий client ID.
3. Импортировать `schema.sql` в существующую MySQL БД, проверить PHP `curl`, PDO MySQL и сессии.
4. Развернуть код и проверить реальный OAuth callback, CORS/cookie с `game.bukwosha.ru`, новый аккаунт, повторный вход, logout/delete, гостевой режим и конфликт сохранений.

**Статус:** код подготовлен локально; серверная настройка, OAuth-проверка и production deployment не выполнены. Не отправлять на production до перевыпуска секрета и импорта схемы.
