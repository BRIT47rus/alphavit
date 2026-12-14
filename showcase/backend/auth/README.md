# Вход через Яндекс ID и облачный прогресс

## Адреса

- OAuth Redirect URI: `https://bukwosha.ru/auth/yandex/callback.php`
- OAuth start: `/auth/yandex/start.php`
- Session status: `/auth/status.php`
- Progress API: `/auth/progress.php`
- Logout: `/auth/logout.php`
- Delete account and server save: `/auth/delete.php`

## Серверная настройка

1. В Яндекс OAuth создать приложение типа **«Для авторизации пользователей»**, платформа **«Веб-сервисы»**. Для входа используется `login:info`; почта, телефон, дата рождения и портрет не запрашиваются.
2. На хостинге скопировать `config.example.php` в `/www/bukwosha.ru/auth/config.php` и заполнить `client_id` и **новый** `client_secret`. Не коммитить и не отправлять секрет в клиентский код.
3. Импортировать `schema.sql` в ту же БД, которая указана в серверном `/payment/config.php`.
4. Проверить, что PHP-хостинг поддерживает `curl`, PDO MySQL и PHP-сессии.
5. Развернуть код в `/www/bukwosha.ru/auth/`.

`config.php` и `schema.sql` исключены из автоматической FTP-загрузки. Секреты остаются на сервере. Сессия использует `Secure`, `HttpOnly`, `SameSite=Lax` cookie для `.bukwosha.ru`; API разрешает запросы только с `bukwosha.ru` и `game.bukwosha.ru`.

Без входа игра продолжает работать с локальным сохранением. Серверный снимок исключает ключи подписки и пользовательский список слов.
