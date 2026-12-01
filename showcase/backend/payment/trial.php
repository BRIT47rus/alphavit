<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

/*
 * Пробный период за оценку сайта (плашка на bukwosha.ru, Яндекс Браузер).
 * Оценку проверить нельзя - выдача по честному слову. Один пробный период на e-mail:
 * строка в paid_users с уникальным e-mail; если почта уже есть (оплата или пробный) - 409.
 * Код уходит письмом; ввод в игре - родительская зона → «Подписка «Буквоша+»» (check.php).
 * Ответ: 200 { sent } | 400 { error: email } | 409 { used } | 500 { error }.
 * Плашка на том же домене, что и эндпоинт - CORS не нужен.
 */

const TRIAL_DAYS = 7;

function send_trial_mail(string $to, string $code): bool
{
    $c = payment_config();
    $days = TRIAL_DAYS;
    $subject = '=?UTF-8?B?' . base64_encode('Пробный период «Буквоша+» активирован') . '?=';
    $body = "Здравствуйте!\n\n"
        . "Спасибо за оценку сайта. Пробный период «Буквоша+» на {$days} дней открыт.\n\n"
        . "Код активации: {$code}\n\n"
        . "Введите его в игре: родительская зона → «Подписка «Буквоша+»» → ввод кода.\n"
        . "Игра: " . GAME_URL . "\n";
    $headers = "From: {$c['mail_from']}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n";
    return mail($to, $subject, $body, $headers);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(405, ['error' => 'method']);
}

try {
    $email = normalize_email(request_field('email'));
    if ($email === null) {
        json_out(400, ['error' => 'email']);
    }

    $code = make_access_code();
    try {
        db()->prepare(
            "INSERT INTO paid_users (email, access_code, status, paid_at, expires_at)
             VALUES (?, ?, 'paid', NOW(), NOW() + INTERVAL " . TRIAL_DAYS . " DAY)"
        )->execute([$email, $code]);
    } catch (PDOException $e) {
        // 23000 — нарушение уникальности: почта уже есть (оплата или пробный период)
        if ($e->getCode() === '23000') {
            json_out(409, ['used' => true]);
        }
        throw $e;
    }

    if (!send_trial_mail($email, $code)) {
        // Письмо не ушло — убираем строку, чтобы можно было запросить снова
        db()->prepare('DELETE FROM paid_users WHERE email = ? AND access_code = ?')->execute([$email, $code]);
        json_out(500, ['error' => 'mail']);
    }
    json_out(200, ['sent' => true]);
} catch (Throwable $e) {
    log_payment('trial: ' . $e->getMessage());
    json_out(500, ['error' => 'retry']);
}
