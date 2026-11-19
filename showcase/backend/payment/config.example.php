<?php
/*
 * Шаблон настроек оплаты. На сервере скопировать в config.php и заполнить.
 * config.php НЕ коммитится (см. showcase/.gitignore). chmod 600.
 */
return [
    // Кабинет ЮKassa → Интеграция → Ключи API (для тестового режима — тестовые ключи)
    'shop_id' => 'ВАШ_SHOP_ID',
    'secret_key' => 'ВАШ_СЕКРЕТНЫЙ_КЛЮЧ',

    // Должна совпадать с SUBSCRIPTION_PRICE в showcase/src/config.mjs (рубли, целое).
    // Подписка на 30 дней с момента оплаты (SUBSCRIPTION_DAYS в lib.php).
    'price' => 150,

    // Чек 54-ФЗ: включать только если магазин в ЮKassa подключён к фискализации
    'fiscal' => false,
    'vat_code' => 1,

    // Публичный адрес сайта без слэша в конце
    'site_url' => 'https://ваш-домен.ru',

    // Адрес игры без слэша в конце: сюда ЮKassa возвращает покупателя после оплаты
    'game_url' => 'https://game.ваш-домен.ru',

    'mail_from' => 'noreply@ваш-домен.ru',

    'db_host' => 'localhost',
    'db_name' => 'bukvosha_payments',
    'db_user' => 'ВАШ_ПОЛЬЗОВАТЕЛЬ_БД',
    'db_pass' => 'ВАШ_ПАРОЛЬ_БД',
];
