<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

auth_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    auth_json(405, ['error' => 'method']);
}
// Не создаём PHP-сессию и cookie на каждом гостевом просмотре.
if (empty($_COOKIE['bukwosha_parent'])) {
    auth_json(200, ['authenticated' => false]);
}
auth_start_session();
$userId = $_SESSION['auth_user_id'] ?? null;
if (!is_int($userId) && !(is_string($userId) && ctype_digit($userId))) {
    auth_json(200, ['authenticated' => false]);
}
$accountKey = $_SESSION['auth_account_key'] ?? null;
if (!is_string($accountKey) || !preg_match('/^[a-f0-9]{32}$/', $accountKey)) {
    auth_json(401, ['error' => 'session']);
}
auth_json(200, [
    'authenticated' => true,
    'csrf' => auth_csrf_token(),
    'account_key' => $accountKey,
]);
