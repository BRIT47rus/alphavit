<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

/*
 * Активация по коду из письма. Проверка только по коду, без e-mail:
 * иначе по адресу чужого человека можно узнать, есть ли у него подписка.
 * Ответ всегда содержит только поле access.
 * CORS открыт: клиент игры в вебе (Яндекс Игры) ходит сюда с другого домена.
 * Код — секрет, без него ответ ничего не раскрывает.
 */

header('Access-Control-Allow-Origin: *');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 86400');
    http_response_code(204);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(405, ['error' => 'method']);
}

try {
    $code = normalize_code(request_field('code'));
    if ($code === null) {
        json_out(200, ['access' => false]);
    }

    $st = db()->prepare("SELECT 1 FROM paid_users WHERE access_code = ? AND status = 'paid' LIMIT 1");
    $st->execute([$code]);
    json_out(200, ['access' => $st->fetch() !== false]);
} catch (Throwable $e) {
    log_payment('check: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
