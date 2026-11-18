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

    $pdo = db();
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

    $payload = [
        'amount' => ['value' => price_value(), 'currency' => 'RUB'],
        'capture' => true,
        'confirmation' => [
            'type' => 'redirect',
            'return_url' => $cfg['site_url'] . '/subscription/?paid=1',
        ],
        'description' => 'Подписка Буквоша+',
        'metadata' => ['email' => $email],
    ];
    if (!empty($cfg['fiscal'])) {
        $payload['receipt'] = [
            'customer' => ['email' => $email],
            'items' => [[
                'description' => 'Подписка Буквоша+ (1 месяц)',
                'quantity' => '1.00',
                'amount' => ['value' => price_value(), 'currency' => 'RUB'],
                'vat_code' => (int) $cfg['vat_code'],
                'payment_subject' => 'service',
                'payment_mode' => 'full_payment',
            ]],
        ];
    }

    $payment = yookassa_request('POST', '/payments', $payload, bin2hex(random_bytes(16)));
    $confirmationUrl = $payment['confirmation']['confirmation_url'] ?? null;
    if (!is_string($confirmationUrl) || !is_string($payment['id'] ?? null)) {
        throw new RuntimeException('ЮKassa: в ответе нет confirmation_url');
    }

    $pdo->prepare(
        "UPDATE paid_users SET yookassa_payment_id = ?, status = 'pending'
         WHERE email = ? AND status <> 'paid'"
    )->execute([$payment['id'], $email]);

    if ($wantsHtml) {
        header('Location: ' . $confirmationUrl, true, 303);
        exit;
    }
    json_out(200, ['confirmation_url' => $confirmationUrl]);
} catch (Throwable $e) {
    log_payment('create: ' . $e->getMessage());
    $fail(502, 'error');
}
