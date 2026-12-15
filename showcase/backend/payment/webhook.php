<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

/*
 * Уведомление ЮKassa. Тело НЕ доверяем: из него берём только id платежа,
 * затем сами запрашиваем платёж у API (GET /v3/payments/{id}) и решаем по ответу.
 * Коды: 200 — принято (в т.ч. повтор и чужие события), 400 — проверка не прошла,
 * 500 — временная ошибка, ЮKassa повторит уведомление.
 */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(405, ['error' => 'method']);
}

try {
    $body = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($body) || !isset($body['event'], $body['object']['id'])) {
        log_payment('webhook: некорректное тело');
        json_out(400, ['error' => 'bad_body']);
    }
    if ($body['event'] !== 'payment.succeeded') {
        json_out(200, ['ignored' => true]);
    }

    $paymentId = (string) $body['object']['id'];
    if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $paymentId)) {
        log_payment('webhook: некорректный id платежа');
        json_out(400, ['error' => 'bad_id']);
    }

    $payment = yookassa_request('GET', '/payments/' . $paymentId);

    $amountOk = ($payment['amount']['value'] ?? null) === price_value()
        && ($payment['amount']['currency'] ?? null) === 'RUB';
    $paidOk = ($payment['id'] ?? null) === $paymentId
        && ($payment['status'] ?? null) === 'succeeded'
        && ($payment['paid'] ?? false) === true;
    $email = normalize_email((string) ($payment['metadata']['email'] ?? ''));

    if (!$paidOk || !$amountOk || $email === null) {
        log_payment('webhook: проверка API не прошла для ' . $paymentId
            . ' (status=' . ($payment['status'] ?? '-') . ', amount=' . ($payment['amount']['value'] ?? '-') . ')');
        json_out(400, ['error' => 'not_verified']);
    }

    $pdo = db();
    $pdo->beginTransaction();

    $st = $pdo->prepare(
        'SELECT id, status, access_code, yookassa_payment_id,
                (expires_at IS NOT NULL AND expires_at > NOW()) AS active
         FROM paid_users WHERE email = ? FOR UPDATE'
    );
    $st->execute([$email]);
    $row = $st->fetch();

    if (!$row) {
        $pdo->rollBack();
        log_payment('webhook: нет записи для оплаты ' . $paymentId . ' — проверить вручную');
        json_out(400, ['error' => 'unknown_email']);
    }

    // Повтор уведомления о том же платеже: ничего не меняем
    if ($row['status'] === 'paid' && $row['yookassa_payment_id'] === $paymentId) {
        $pdo->commit();
        json_out(200, ['ok' => true]);
    }
    // Другой платеж, пока подписка действует: срок и код не трогаем
    if ($row['status'] === 'paid' && (int) $row['active'] === 1) {
        $pdo->commit();
        log_payment('webhook: повторная оплата ' . $paymentId . ' при действующей подписке — проверить возврат');
        json_out(200, ['ok' => true]);
    }

    // Возврат к уже оплаченной (истёкшей) подписке: код прежний, срок снова 30 дней.
    // Новая подписка: новый код.
    $renewal = $row['status'] === 'paid';
    $code = $renewal ? $row['access_code'] : make_access_code();
    $pdo->prepare(
        "UPDATE paid_users SET status = 'paid', access_code = ?, yookassa_payment_id = ?, paid_at = NOW(),
                expires_at = NOW() + INTERVAL " . SUBSCRIPTION_DAYS . " DAY
         WHERE id = ?"
    )->execute([$code, $paymentId, $row['id']]);

    if (!send_code_mail($email, $code, $renewal)) {
        $pdo->rollBack();
        log_payment('webhook: mail() не принял письмо для ' . $paymentId . ' — повтор от ЮKassa');
        json_out(500, ['error' => 'mail']);
    }

    $pdo->commit();
    json_out(200, ['ok' => true]);
} catch (YooKassaError $e) {
    $notFound = $e->httpStatus === 404;
    log_payment('webhook: ' . $e->getMessage());
    json_out($notFound ? 400 : 500, ['error' => $notFound ? 'not_found' : 'retry']);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    log_payment('webhook: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
