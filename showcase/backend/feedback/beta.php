<?php
declare(strict_types=1);

/*
 * Запись на бета-тест игры «Словарные слова» (страница /igry/slovarnye-slova/
 * и статья /poleznoe/slovarnye-slova-kak-uchit/): форма «почта + согласие
 * помогать в улучшении игры» → письмо владельцу.
 *
 * Схема та же, что у feedback.php: mail() шлёт MTA хостинга, секретов нет,
 * адреса захардкожены. Отдельный эндпоинт (а не topic в feedback.php), чтобы
 * не трогать рабочий поток обратной связи и считать заявки отдельной темой.
 */

ini_set('display_errors', '0'); // JSON-эндпоинт: предупреждения PHP — только в error_log

const MAIL_FROM = 'noreply@bukwosha.ru';
const MAIL_TO = 'bukwosha@mail.ru';
const SUBJECT = 'Запись на бета-тест «Словарные слова» (bukwosha.ru)';
const RATE_LIMIT = 5;      // заявок с одного IP…
const RATE_WINDOW = 3600;  // …за час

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

/* Простой троттлинг по IP во временной папке — как в feedback.php. */
function too_many_requests(): bool
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $file = sys_get_temp_dir() . '/beta-' . hash('sha256', $ip) . '.json';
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
$consent = trim((string) ($_POST['consent'] ?? ''));

/* filter_var заодно отсекает \r\n в заголовках (Reply-To) — инъекции невозможны */
if (strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    json_out(400, ['error' => 'email']);
}
/* Галка согласия обязательна: без неё заявку не принимаем. */
if ($consent !== '1' && $consent !== 'on') {
    json_out(400, ['error' => 'consent']);
}

$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$text = "Новая заявка на бета-тест игры «Словарные слова» (bukwosha.ru).\n\n"
    . "E-mail: {$email}\n"
    . "Согласие помогать в улучшении игры: да\n"
    . 'Дата: ' . date('d.m.Y H:i') . "\n"
    . "IP: {$ip}\n";

$headers = "From: " . MAIL_FROM . "\r\n"
    . "Reply-To: {$email}\r\n" // ответ тестеру уходит сразу из почтового клиента
    . "MIME-Version: 1.0\r\n"
    . "Content-Type: text/plain; charset=UTF-8\r\n"
    . "Content-Transfer-Encoding: base64\r\n";
$body = chunk_split(base64_encode($text));

if (!mail(MAIL_TO, utf8_subject(SUBJECT), $body, $headers)) {
    error_log('[beta] mail() вернул false: ' . $email);
    json_out(500, ['error' => 'send']);
}

json_out(200, ['ok' => true]);
