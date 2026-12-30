<?php
/*
 * Server-only settings for Yandex ID login.
 * Copy to config.php on the server; never commit the real file or expose it to JS.
 */
return [
    'client_id' => 'YANDEX_OAUTH_CLIENT_ID',
    'client_secret' => 'YANDEX_OAUTH_CLIENT_SECRET',
    'redirect_uri' => 'https://bukwosha.ru/auth/yandex/callback.php',
    'session_domain' => '.bukwosha.ru',
    'registration_mail_to' => 'bukwosha@mail.ru', // Optional. Set to '' to disable first-login mail.
];
