<?php
declare(strict_types=1);

// JSON-эндпоинты: предупреждения PHP (например от mail()) — только в error_log, не в ответ
ini_set('display_errors', '0');

const YOOKASSA_API = 'https://api.yookassa.ru/v3';
// Без похожих символов (0/O, 1/I/L): код вводят с письма
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// Подписка на 30 дней от оплаты: expires_at = NOW() + SUBSCRIPTION_DAYS (webhook.php).
// Продление - повторная оплата с тем же кодом. Подписки «навсегда» (дата 2099) оплачены до перехода.
const SUBSCRIPTION_DAYS = 30;
// Подписка привязана к устройствам: один код можно активировать максимум на N устройствах.
// Каждое устройство отправляет свой device_id при активации; сервер проверяет лимит.
const MAX_DEVICES_PER_CODE = 3;
const GAME_URL = 'https://game.bukwosha.ru/';

function payment_config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $path = __DIR__ . '/config.php';
        if (!is_file($path)) {
            throw new RuntimeException('config.php не найден');
        }
        $cfg = require $path;
    }
    return $cfg;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = payment_config();
        $dsn = 'mysql:host=' . $c['db_host'] . ';dbname=' . $c['db_name'] . ';charset=utf8mb4';
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function json_out(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

function log_payment(string $msg): void
{
    error_log('[payment] ' . $msg);
}

/* Тело запроса: JSON (fetch) или form-data (форма без JS). */
function request_field(string $name): string
{
    static $json = null;
    if ($json === null) {
        $decoded = json_decode((string) file_get_contents('php://input'), true);
        $json = is_array($decoded) ? $decoded : [];
    }
    $value = $json[$name] ?? $_POST[$name] ?? '';
    return is_scalar($value) ? trim((string) $value) : '';
}

function normalize_email(string $raw): ?string
{
    $email = mb_strtolower(trim($raw));
    if ($email === '' || strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        return null;
    }
    return $email;
}

function make_access_code(): string
{
    $alphabet = CODE_ALPHABET;
    $max = strlen($alphabet) - 1;
    $groups = [];
    for ($g = 0; $g < 4; $g++) {
        $part = '';
        for ($i = 0; $i < 4; $i++) {
            $part .= $alphabet[random_int(0, $max)];
        }
        $groups[] = $part;
    }
    return implode('-', $groups);
}

/* Ввод пользователя → канонический код XXXX-XXXX-XXXX-XXXX или null. */
function normalize_code(string $raw): ?string
{
    $clean = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $raw) ?? '');
    if (strlen($clean) !== 16 || strspn($clean, CODE_ALPHABET) !== 16) {
        return null;
    }
    return implode('-', str_split($clean, 4));
}

function price_value(): string
{
    return number_format((float) payment_config()['price'], 2, '.', '');
}

final class YooKassaError extends RuntimeException
{
    public function __construct(public readonly int $httpStatus, string $message)
    {
        parent::__construct($message);
    }
}

/* Запрос к API ЮKassa. Бросает YooKassaError при сети (httpStatus 0) и HTTP ≥ 400. */
function yookassa_request(string $method, string $path, ?array $body = null, ?string $idempotenceKey = null): array
{
    $c = payment_config();
    $headers = ['Accept: application/json'];
    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
    }
    if ($idempotenceKey !== null) {
        $headers[] = 'Idempotence-Key: ' . $idempotenceKey;
    }

    $ch = curl_init(($c['api_base'] ?? YOOKASSA_API) . $path);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_USERPWD => $c['shop_id'] . ':' . $c['secret_key'],
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_UNICODE));
    }
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    if ($raw === false) {
        throw new YooKassaError(0, 'ЮKassa: сетевая ошибка: ' . $error);
    }
    $data = json_decode((string) $raw, true);
    if ($status >= 400 || !is_array($data)) {
        throw new YooKassaError($status, 'ЮKassa HTTP ' . $status . ': ' . substr((string) $raw, 0, 300));
    }
    return $data;
}

function send_code_mail(string $to, string $code, bool $renewal = false): bool
{
    $c = payment_config();
    if ($renewal) {
        $subject = '=?UTF-8?B?' . base64_encode('Подписка «Буквоша+» снова включена') . '?=';
        $body = "Здравствуйте!\n\n"
            . "Подписка «Буквоша+» снова действует на " . SUBSCRIPTION_DAYS . " дней - доступ без рекламы и все игры.\n\n"
            . "Код прежний: {$code}\n\n"
            . "Код можно ввести в игре, в родительской зоне, раздел «Подписка «Буквоша+»»:\n"
            . GAME_URL . "\n";
    } else {
        $subject = '=?UTF-8?B?' . base64_encode('Код активации подписки «Буквоша+»') . '?=';
        $body = "Здравствуйте!\n\n"
            . "Спасибо за оплату подписки «Буквоша+» - доступ без рекламы и все игры на " . SUBSCRIPTION_DAYS . " дней с момента оплаты.\n\n"
            . "Код активации: {$code}\n\n"
            . "Введите его в игре: родительская зона → «Подписка «Буквоша+»» → ввод кода.\n"
            . "Код можно активировать на 3 устройствах.\n\n"
            . "Игра: " . GAME_URL . "\n";
    }
    $headers = "From: {$c['mail_from']}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n";
    return mail($to, $subject, $body, $headers);
}
