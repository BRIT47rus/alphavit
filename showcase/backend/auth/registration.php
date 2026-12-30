<?php
declare(strict_types=1);

// Only the server config controls the recipient. Never include a profile or session identifier.
function auth_registration_notice(array $config, string $candidate, string $stored, ?callable $send = null): void
{
    // The upsert preserves the first key for a unique Yandex ID, even on parallel sign-ins.
    if (!hash_equals($stored, $candidate)) return;
    $to = $config['registration_mail_to'] ?? 'bukwosha@mail.ru';
    if ($to === '') return;
    try {
        if ($send === null && function_exists('fastcgi_finish_request')) fastcgi_finish_request();
        if (!is_string($to) || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Invalid mailbox');
        }
        $time = (new DateTimeImmutable('now', new DateTimeZone('Europe/Moscow')))->format('d.m.Y H:i');
        $subject = '=?UTF-8?B?' . base64_encode('Буквоша · Новая регистрация') . '?=';
        $text = "В Буквоше появился новый семейный кабинет.\r\nПервый вход через Яндекс ID — {$time} мск.\r\n";
        $headers = "From: Bukwosha <noreply@bukwosha.ru>\r\nMIME-Version: 1.0\r\n"
            . "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64";
        $send ??= 'mail';
        if (@$send($to, $subject, chunk_split(base64_encode($text)), $headers)) return;
    } catch (Throwable $e) {
        // A disabled or unavailable mail service must not prevent sign-in.
    }
    error_log('[auth] registration notification could not be sent');
}
