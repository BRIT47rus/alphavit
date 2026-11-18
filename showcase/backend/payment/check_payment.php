<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

/*
 * Статус платежа после возврата с ЮKassa (оплата и отмена приходят на один return_url).
 * Вход: ref (ключ идемпотентности из return_url). Ответ: только { status }.
 * Ничего не меняет: код выдаёт webhook.php, e-mail и сумму здесь не отдаём.
 */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(405, ['error' => 'method']);
}

try {
    $ref = strtolower(request_field('ref'));
    if (!preg_match('/^[0-9a-f]{32,64}$/', $ref)) {
        json_out(400, ['error' => 'bad_ref']);
    }

    $st = db()->prepare('SELECT payment_id FROM payment_attempts WHERE checkout_ref = ?');
    $st->execute([$ref]);
    $row = $st->fetch();
    if (!$row) {
        json_out(404, ['error' => 'not_found']);
    }

    $payment = yookassa_request('GET', '/payments/' . $row['payment_id']);
    json_out(200, ['status' => is_string($payment['status'] ?? null) ? $payment['status'] : 'unknown']);
} catch (YooKassaError $e) {
    if ($e->httpStatus === 404) {
        json_out(404, ['error' => 'not_found']);
    }
    log_payment('check_payment: ' . $e->getMessage());
    json_out(502, ['error' => 'retry']);
} catch (Throwable $e) {
    log_payment('check_payment: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
