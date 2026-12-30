<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

/* Ответ: JSON для fetch (Accept: application/json) или редирект для формы без JS. */
$wantsHtml = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'text/html');
$fail = static function (int $status, string $error) use ($wantsHtml): void {
    if ($wantsHtml) {
        header('Location: /subscription/?pay=' . $error . '#pay', true, 303);
        exit;
    }
    json_out($status, ['error' => $error]);
};

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(405, ['error' => 'method']);
}

try {
    $cfg = payment_config();
    $price = (float) ($cfg['price'] ?? 0);
    if ($price <= 0) {
        $fail(503, 'unavailable');
    }

    $email = normalize_email(request_field('email'));
    if ($email === null) {
        $fail(400, 'invalid_email');
    }

    // Нонс формы (UUID или 32 hex). Пусто — старый клиент без JS: ключ случайный, как раньше
    $nonce = strtolower(request_field('idempotence_nonce'));
    if ($nonce !== '' && !preg_match('/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{32})$/', $nonce)) {
        $fail(400, 'invalid_nonce');
    }

    $pdo = db();
    // The session, never the entered e-mail, determines the owner of this checkout.
    $owner = null;
    if (isset($_COOKIE['bukwosha_parent']) || isset($_SERVER['HTTP_X_BUKWOSHA_CSRF'])) {
        require_once __DIR__ . '/../auth/lib.php';
        auth_start_session();
        if (isset($_SESSION['auth_user_id']) || isset($_SERVER['HTTP_X_BUKWOSHA_CSRF'])) {
            $owner = auth_require_user();
            auth_require_csrf();
        }
        session_write_close();
    }
    if ($owner !== null) {
        $current = $pdo->prepare(
            "SELECT 1 FROM bukwosha_account_payments a JOIN paid_users p ON a.payment_id = p.yookassa_payment_id
             WHERE a.user_id = ? AND p.status = 'paid' AND p.expires_at > NOW() LIMIT 1"
        );
        $current->execute([$owner]);
        if ($current->fetchColumn()) $fail(409, 'already_paid');
    }
    $st = $pdo->prepare('SELECT status, (expires_at IS NOT NULL AND expires_at > NOW()) AS active FROM paid_users WHERE email = ?');
    $st->execute([$email]);
    $row = $st->fetch();
    if ($row && $row['status'] === 'paid' && (int) $row['active'] === 1) {
        $fail(409, 'already_paid');
    }

    // Истёкшая подписка (status paid) остаётся paid: её продлит webhook с тем же кодом
    $pdo->prepare(
        "INSERT INTO paid_users (email, status) VALUES (?, 'pending')
         ON DUPLICATE KEY UPDATE email = email"
    )->execute([$email]);

    // Ключ ЮKassa = SHA-256(нонс|e-mail), 64 символа. Повтор клика — тот же ключ и то же тело → тот же платёж.
    // Другой e-mail — другой ключ (иначе ЮKassa отвергает тот же ключ с другим телом).
    // Без нонса (старый клиент, без JS) — случайный ключ, как раньше.
    $scope = $owner === null ? '' : '|parent:' . $owner;
    $idemKey = $nonce !== '' ? hash('sha256', $nonce . '|' . $email . $scope) : bin2hex(random_bytes(16));

    // return_url один и для оплаты, и для отмены. Возвращаем на сайт: страница по ref заберёт код (claim.php)
    // и включит подписку на этом устройстве сразу.
    $payload = [
        'amount' => ['value' => price_value(), 'currency' => 'RUB'],
        'capture' => true,
        'confirmation' => [
            'type' => 'redirect',
            'return_url' => ($cfg['site_url'] ?? 'https://bukwosha.ru') . '/subscription/?ref=' . $idemKey,
        ],
        'description' => 'Подписка Буквоша+',
        'metadata' => ['email' => $email],
    ];
    if (!empty($cfg['fiscal'])) {
        $payload['receipt'] = [
            'customer' => ['email' => $email],
            'items' => [[
                'description' => 'Подписка Буквоша+ (' . SUBSCRIPTION_DAYS . ' дней)',
                'quantity' => '1.00',
                'amount' => ['value' => price_value(), 'currency' => 'RUB'],
                'vat_code' => (int) $cfg['vat_code'],
                'payment_subject' => 'service',
                'payment_mode' => 'full_payment',
            ]],
        ];
    }

    $payment = yookassa_request('POST', '/payments', $payload, $idemKey);
    $confirmationUrl = $payment['confirmation']['confirmation_url'] ?? null;
    if (!is_string($confirmationUrl) || !is_string($payment['id'] ?? null)) {
        throw new RuntimeException('ЮKassa: в ответе нет confirmation_url');
    }

    $pdo->beginTransaction();
    $pdo->prepare(
        "UPDATE paid_users SET yookassa_payment_id = ?, status = 'pending'
         WHERE email = ? AND status <> 'paid'"
    )->execute([$payment['id'], $email]);

    // Повтор клика вернёт тот же платёж: строка с тем же ref обновится тем же id
    $pdo->prepare(
        'INSERT INTO payment_attempts (checkout_ref, payment_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE payment_id = VALUES(payment_id)'
    )->execute([$idemKey, $payment['id']]);
    if ($owner !== null) {
        $pdo->prepare(
            'INSERT INTO bukwosha_account_payments (payment_id, user_id) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE payment_id = payment_id'
        )->execute([$payment['id'], $owner]);
    }
    $pdo->commit();

    if ($wantsHtml) {
        header('Location: ' . $confirmationUrl, true, 303);
        exit;
    }
    json_out(200, ['confirmation_url' => $confirmationUrl]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    log_payment('create: ' . $e->getMessage());
    $fail(502, 'error');
}
