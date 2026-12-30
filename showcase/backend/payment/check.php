<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/devices.php';

/*
 * Проверка подписки по коду. Поддерживает два режима:
 * 1. Обычная проверка (без device_id): вернуть access по коду, без учёта устройств.
 *    Используется для периодической проверки статуса подписки.
 * 2. Активация устройства (с device_id): проверить код и зарегистрировать устройство.
 *    Если устройство уже есть — вернуть access. Если нет, но лимит не достигнут — добавить.
 *    Если лимит исчерпан — вернуть access: false, error: 'device_limit'.
 *
 * Ответ: { access, expires_at } или { access: false, error: 'device_limit' }.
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

    $device = request_field('device_id');
    if ($device !== '' && !payment_device_id($device)) json_out(400, ['error' => 'device']);
    $db = db();
    $db->beginTransaction();
    $st = $db->prepare(
        "SELECT UNIX_TIMESTAMP(expires_at) AS exp FROM paid_users
         WHERE access_code = ? AND status = 'paid' AND expires_at > NOW() LIMIT 1 FOR UPDATE"
    );
    $st->execute([$code]);
    $row = $st->fetch();
    $access = $row ? ['access' => true, 'expires_at' => (int) $row['exp'] * 1000] : ['access' => false];
    if ($row && $device !== '' && payment_device($db, $code, $device, true) === 'limit') {
        $access = ['access' => false, 'error' => 'device_limit'];
    }
    $db->commit();
    json_out(200, $access);
} catch (Throwable $e) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    log_payment('check: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
