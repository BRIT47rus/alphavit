<?php
/**
 * Аватар игрока: GET code, p, v.
 *
 * Картинки лежат вне JSON комнаты (файлы в data/avatars), поэтому polling
 * не таскает килобайты на каждый запрос: игроки в ответе несут лишь
 * «img:<версия>», а саму картинку браузер тянет один раз и кеширует.
 *
 * Доступ: код комнаты = секрет ссылки. Без знания кода аватар не получить,
 * а версия в URL меняется при каждой замене картинки.
 */
declare(strict_types=1);

require __DIR__ . '/lib.php';

$code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($_GET['code'] ?? '')) ?? '');
$playerId = (string)($_GET['p'] ?? '');
$version = (string)($_GET['v'] ?? '');

if (!rs_valid_code($code) || !preg_match('/^[A-Za-z0-9]{4,32}$/', $playerId) || !preg_match('/^\d{1,20}$/', $version)) {
    http_response_code(404);
    exit;
}

$room = rs_room_read($code);
if ($room === null) {
    http_response_code(404);
    exit;
}

$avatar = '';
foreach ($room['players'] as $player) {
    if ($player['id'] === $playerId) {
        $avatar = (string)($player['avatar'] ?? '');
        break;
    }
}

if (!preg_match('/^img:(\d+)$/', $avatar, $match) || $match[1] !== $version) {
    http_response_code(404);
    exit;
}

$found = null;
foreach (['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'] as $ext => $type) {
    $file = rs_avatar_dir() . '/' . $code . '-' . $playerId . '.' . $ext;
    if (is_file($file)) {
        $found = [$file, $type];
        break;
    }
}

if ($found === null) {
    http_response_code(404);
    exit;
}

[$file, $type] = $found;
$size = (int)@filesize($file);
if ($size <= 0) {
    http_response_code(404);
    exit;
}

header('Content-Type: ' . $type);
header('Content-Length: ' . $size);
// Версия в URL меняется при замене — можно кешировать надолго.
header('Cache-Control: public, max-age=31536000, immutable');
header('X-Content-Type-Options: nosniff');
readfile($file);
