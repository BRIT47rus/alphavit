<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require_once __DIR__ . '/studio-access.php';

auth_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    auth_json(405, ['error' => 'method']);
}
// A fresh browser needs only the feature switches. Public pages also work before setup.
try {
    $config = auth_config();
} catch (Throwable $e) {
    if (!empty($_COOKIE['bukwosha_parent'])) auth_json(503, ['error' => 'unavailable']);
    $config = [];
}
$features = ['content' => studio_enabled($config), 'presence' => studio_tracking($config)];
// Не создаём PHP-сессию и cookie на каждом гостевом просмотре.
if (empty($_COOKIE['bukwosha_parent'])) {
    auth_json(200, ['authenticated' => false] + $features);
}
auth_start_session();
$userId = $_SESSION['auth_user_id'] ?? null;
if (!is_int($userId) && !(is_string($userId) && ctype_digit($userId))) {
    auth_json(200, ['authenticated' => false] + $features);
}
$accountKey = $_SESSION['auth_account_key'] ?? null;
if (!is_string($accountKey) || !preg_match('/^[a-f0-9]{32}$/', $accountKey)) {
    auth_json(401, ['error' => 'session']);
}
auth_json(200, [
    'authenticated' => true,
    'csrf' => auth_csrf_token(),
    'account_key' => $accountKey,
    'admin' => studio_admin($config, (int) $userId),
    'moderator' => is_array($config['council_moderator_ids'] ?? null)
        && in_array((int) $userId, $config['council_moderator_ids'], true),
] + $features);
