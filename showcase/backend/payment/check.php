<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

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

    $device_id = request_field('device_id');
    // device_id — UUID v4 (36 символов) или 32 hex без дефисов
    if ($device_id !== '' && !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $device_id)
        && !preg_match('/^[0-9a-f]{32}$/i', $device_id)) {
        $device_id = ''; // невалидный формат — игнорируем
    }

    // Срок сравниваем в БД (NOW() и expires_at в одной таймзоне). Истёкшая подписка — access false.
    $st = db()->prepare(
        "SELECT id, UNIX_TIMESTAMP(expires_at) AS exp FROM paid_users
         WHERE access_code = ? AND status = 'paid' AND expires_at > NOW() LIMIT 1"
    );
    $st->execute([$code]);
    $row = $st->fetch();
    if (!$row) {
        json_out(200, ['access' => false]);
    }

    $expires_at = (int) $row['exp'] * 1000;

    // Если device_id прислан — это активация устройства. Проверяем лимит.
    if ($device_id !== '') {
        // Устройство уже зарегистрировано?
        $stDev = db()->prepare(
            'SELECT 1 FROM device_activations WHERE access_code = ? AND device_id = ? LIMIT 1'
        );
        $stDev->execute([$code, $device_id]);
        if ($stDev->fetch()) {
            // Устройство уже есть — доступ разрешён
            json_out(200, ['access' => true, 'expires_at' => $expires_at]);
        }

        // Устройство новое. Считаем количество уже зарегистрированных.
        $stCount = db()->prepare(
            'SELECT COUNT(*) AS cnt FROM device_activations WHERE access_code = ?'
        );
        $stCount->execute([$code]);
        $count = (int) $stCount->fetch()['cnt'];

        if ($count >= MAX_DEVICES_PER_CODE) {
            // Лимит исчерпан
            json_out(200, ['access' => false, 'error' => 'device_limit']);
        }

        // Добавляем устройство
        $stIns = db()->prepare(
            'INSERT INTO device_activations (access_code, device_id) VALUES (?, ?)'
        );
        $stIns->execute([$code, $device_id]);
    }

    json_out(200, ['access' => true, 'expires_at' => $expires_at]);
} catch (Throwable $e) {
    log_payment('check: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
