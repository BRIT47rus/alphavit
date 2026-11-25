<?php
declare(strict_types=1);

/*
 * Обратная связь с витрины bukwosha.ru: форма в подвале → письмо владельцу.
 *
 * В отличие от backend/payment/ секретов здесь нет (mail() шлёт MTA хостинга,
 * пароль ящика не нужен), поэтому адреса захардкожены — деплой работает
 * без ручного config.php. При смене домена/почты править константы ниже.
 */

ini_set('display_errors', '0'); // JSON-эндпоинт: предупреждения PHP — только в error_log

const MAIL_FROM = 'noreply@bukwosha.ru';
const MAIL_TO = 'bukwosha@mail.ru';
const SUBJECT = 'Обратная связь с сайта bukwosha.ru';
const MAX_MESSAGE = 4000;                 // символы; совпадает с maxlength в форме
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;  // лимит совпадает с подсказкой в форме
const RATE_LIMIT = 5;                     // писем с одного IP…
const RATE_WINDOW = 3600;                 // …за час
/* Разрешённые типы вложения → расширение имени файла в письме */
const IMAGE_MIME_EXT = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
];

function json_out(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

function utf8_subject(string $text): string
{
    return '=?UTF-8?B?' . base64_encode($text) . '?=';
}

/* Простой троттлинг по IP во временной папке: не более RATE_LIMIT за RATE_WINDOW.
   Не БД и не сессия — переживает рестарт PHP и не требует ничего от хостинга. */
function too_many_requests(): bool
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $file = sys_get_temp_dir() . '/fb-' . hash('sha256', $ip) . '.json';
    $now = time();
    $stamps = [];
    if (is_file($file)) {
        $stamps = json_decode((string) file_get_contents($file), true);
        if (!is_array($stamps)) {
            $stamps = [];
        }
    }
    $stamps = array_values(array_filter($stamps, static fn ($t) => is_int($t) && $now - $t < RATE_WINDOW));
    if (count($stamps) >= RATE_LIMIT) {
        return true;
    }
    $stamps[] = $now;
    file_put_contents($file, json_encode($stamps), LOCK_EX);
    return false;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_out(405, ['error' => 'method']);
}

/* Honeypot: скрытое поле-ловушка для ботов. Заполнено → тихий «успех», письмо не шлём. */
if (trim((string) ($_POST['website'] ?? '')) !== '') {
    json_out(200, ['ok' => true]);
}

if (too_many_requests()) {
    json_out(429, ['error' => 'rate_limited']);
}

$email = mb_strtolower(trim((string) ($_POST['email'] ?? '')));
$message = trim((string) ($_POST['message'] ?? ''));

/* filter_var заодно отсекает \r\n в заголовках (Reply-To) — инъекции невозможны */
if (strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    json_out(400, ['error' => 'email']);
}
if ($message === '' || mb_strlen($message) > MAX_MESSAGE) {
    json_out(400, ['error' => 'message']);
}

/* Картинка не обязательна: проверяем только если файл прислали. */
$attachment = null;
if (isset($_FILES['image']) && is_array($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    $f = $_FILES['image'];
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        json_out(400, ['error' => 'upload']);
    }
    if (($f['size'] ?? 0) <= 0 || $f['size'] > MAX_IMAGE_BYTES) {
        json_out(400, ['error' => 'size']);
    }
    /* real MIME по содержимому, не по имени файла; fileinfo может быть выключен — фолбэк getimagesize */
    $mime = '';
    if (class_exists('finfo')) {
        $info = new finfo(FILEINFO_MIME_TYPE);
        $mime = (string) ($info->file((string) $f['tmp_name']) ?: '');
    } elseif (function_exists('getimagesize')) {
        $info = getimagesize((string) $f['tmp_name']);
        $mime = is_array($info) ? (string) ($info['mime'] ?? '') : '';
    }
    if (!isset(IMAGE_MIME_EXT[$mime])) {
        json_out(400, ['error' => 'type']);
    }
    $attachment = ['mime' => $mime, 'ext' => IMAGE_MIME_EXT[$mime], 'data' => (string) file_get_contents((string) $f['tmp_name'])];
}

$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$text = "Новое сообщение из формы «Обратная связь» на bukwosha.ru.\n\n"
    . "От: {$email}\n"
    . 'Дата: ' . date('d.m.Y H:i') . "\n"
    . "IP: {$ip}\n\n"
    . "Сообщение:\n{$message}\n";

/* Текст части кодируем base64: пользовательский текст не режется лимитом RFC
   998 символов на строку (длинные строки без переноса ломают mail()). */
$base = "From: " . MAIL_FROM . "\r\n"
    . "Reply-To: {$email}\r\n" // ответ в почтовом клиенте уходит сразу автору
    . "MIME-Version: 1.0\r\n";
if ($attachment !== null) {
    $boundary = 'fb-' . bin2hex(random_bytes(16));
    $headers = $base
        . "Content-Type: multipart/mixed; boundary=\"{$boundary}\"\r\n";
    $body = "--{$boundary}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($text)) . "\r\n"
        . "--{$boundary}\r\n"
        . "Content-Type: {$attachment['mime']}; name=\"screenshot.{$attachment['ext']}\"\r\n"
        . "Content-Transfer-Encoding: base64\r\n"
        . "Content-Disposition: attachment; filename=\"screenshot.{$attachment['ext']}\"\r\n\r\n"
        . chunk_split(base64_encode($attachment['data'])) . "\r\n"
        . "--{$boundary}--";
} else {
    $headers = $base
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n";
    $body = chunk_split(base64_encode($text));
}

if (!mail(MAIL_TO, utf8_subject(SUBJECT), $body, $headers)) {
    error_log('[feedback] mail() вернул false: ' . $email . ' (' . strlen($body) . ' байт)');
    json_out(500, ['error' => 'send']);
}

json_out(200, ['ok' => true]);
