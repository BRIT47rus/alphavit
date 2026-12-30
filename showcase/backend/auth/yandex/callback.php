<?php
declare(strict_types=1);
require __DIR__ . '/../lib.php';
require __DIR__ . '/../registration.php';

auth_start_session();
$expectedState = (string) ($_SESSION['oauth_state'] ?? '');
$verifier = (string) ($_SESSION['oauth_verifier'] ?? '');
$returnTo = (string) ($_SESSION['oauth_return'] ?? 'https://bukwosha.ru/roditelyam/?account=linked');
unset($_SESSION['oauth_state'], $_SESSION['oauth_verifier'], $_SESSION['oauth_return']);

$state = (string) ($_GET['state'] ?? '');
$code = (string) ($_GET['code'] ?? '');
if ($expectedState === '' || $state === '' || !hash_equals($expectedState, $state) || $verifier === '') {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Не удалось подтвердить вход. Вернитесь на сайт и попробуйте ещё раз.';
    exit;
}
if ($code === '') {
    // User declined or closed the Yandex consent flow; guest play remains available.
    header('Cache-Control: no-store');
    header('Location: ' . str_replace('account=linked', 'auth=cancelled', $returnTo), true, 303);
    exit;
}

try {
    $config = auth_config();
    $clientId = trim((string) ($config['client_id'] ?? ''));
    $clientSecret = trim((string) ($config['client_secret'] ?? ''));
    $redirectUri = trim((string) ($config['redirect_uri'] ?? ''));
    if ($clientId === '' || $clientSecret === '' || $redirectUri !== 'https://bukwosha.ru/auth/yandex/callback.php') {
        throw new RuntimeException('OAuth configuration incomplete');
    }

    $token = auth_yandex_request('https://oauth.yandex.ru/token', [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_POSTFIELDS => http_build_query([
            'grant_type' => 'authorization_code',
            'code' => $code,
            'client_id' => $clientId,
            'client_secret' => $clientSecret,
            'redirect_uri' => $redirectUri,
            'code_verifier' => $verifier,
        ], '', '&', PHP_QUERY_RFC3986),
    ]);
    $accessToken = $token['access_token'] ?? null;
    if (!is_string($accessToken) || $accessToken === '') {
        throw new RuntimeException('OAuth token missing');
    }

    $profile = auth_yandex_request('https://login.yandex.ru/info?format=json', [
        CURLOPT_HTTPHEADER => ['Authorization: OAuth ' . $accessToken, 'Accept: application/json'],
    ]);
    $yandexId = $profile['id'] ?? null;
    if (!is_string($yandexId) && !is_int($yandexId)) {
        throw new RuntimeException('Yandex user ID missing');
    }
    $yandexId = (string) $yandexId;
    if ($yandexId === '' || strlen($yandexId) > 64 || !ctype_digit($yandexId)) {
        throw new RuntimeException('Yandex user ID invalid');
    }

    $pdo = auth_db();
    $accountKey = bin2hex(random_bytes(16));
    $stmt = $pdo->prepare(
        'INSERT INTO bukwosha_auth_users (yandex_user_id, account_key) VALUES (?, ?) '
        . 'ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), last_login_at = CURRENT_TIMESTAMP'
    );
    $stmt->execute([$yandexId, $accountKey]);
    $userId = (int) $pdo->lastInsertId();
    if ($userId <= 0) {
        throw new RuntimeException('Account creation failed');
    }
    $keyStmt = $pdo->prepare('SELECT account_key FROM bukwosha_auth_users WHERE id = ? LIMIT 1');
    $keyStmt->execute([$userId]);
    $storedAccountKey = $keyStmt->fetchColumn();
    if (!is_string($storedAccountKey) || !preg_match('/^[a-f0-9]{32}$/', $storedAccountKey)) {
        throw new RuntimeException('Account key missing');
    }

    session_regenerate_id(true);
    $_SESSION['auth_user_id'] = $userId;
    $_SESSION['auth_account_key'] = $storedAccountKey;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    session_write_close();
    header('Cache-Control: no-store');
    header('Location: ' . $returnTo, true, 303);
    auth_registration_notice($config, $accountKey, $storedAccountKey);
    exit;
} catch (Throwable $e) {
    error_log('[auth] callback: ' . $e->getMessage());
    http_response_code(502);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Не получилось войти через Яндекс. Прогресс на устройстве не изменён. Попробуйте позже.';
}
