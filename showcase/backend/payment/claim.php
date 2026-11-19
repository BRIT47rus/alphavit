<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

/*
 * Выдача кода подписки игре после возврата из ЮKassa.
 * Вход: ref (ключ идемпотентности из return_url, 64 hex). Ответ:
 *   { status: 'paid', code } — оплата подтверждена API и код уже выдан вебхуком;
 *   { status: 'pending' }    — оплата ещё обрабатывается, игра повторит запрос;
 *   { status: 'canceled' }   — платёж отменён;
 *   404                      — ref неизвестен.
 * Код отдаётся только по ref: ref есть в адресе возврата и известен только браузеру покупателя.
 * Статус сверяем по API ЮKassa, из тела запроса ничего не доверяем.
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
    $ref = strtolower(request_field('ref'));
    if (!preg_match('/^[0-9a-f]{32,64}$/', $ref)) {
        json_out(400, ['error' => 'bad_ref']);
    }

    $st = db()->prepare('SELECT payment_id FROM payment_attempts WHERE checkout_ref = ?');
    $st->execute([$ref]);
    $attempt = $st->fetch();
    if (!$attempt) {
        json_out(404, ['error' => 'not_found']);
    }

    $payment = yookassa_request('GET', '/payments/' . $attempt['payment_id']);
    $status = $payment['status'] ?? null;

    if ($status === 'canceled') {
        json_out(200, ['status' => 'canceled']);
    }
    if ($status !== 'succeeded' || ($payment['paid'] ?? false) !== true) {
        json_out(200, ['status' => 'pending']);
    }

    $st = db()->prepare(
        "SELECT access_code FROM paid_users
         WHERE yookassa_payment_id = ? AND status = 'paid' AND access_code IS NOT NULL LIMIT 1"
    );
    $st->execute([$attempt['payment_id']]);
    $row = $st->fetch();
    if (!$row) {
        // Оплата есть, вебхук ещё не отработал (или письмо не ушло) — игра повторит запрос
        json_out(200, ['status' => 'pending']);
    }

    json_out(200, ['status' => 'paid', 'code' => $row['access_code']]);
} catch (YooKassaError $e) {
    if ($e->httpStatus === 404) {
        json_out(404, ['error' => 'not_found']);
    }
    log_payment('claim: ' . $e->getMessage());
    json_out(502, ['error' => 'retry']);
} catch (Throwable $e) {
    log_payment('claim: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
