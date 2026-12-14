<?php
declare(strict_types=1);
require __DIR__ . '/../lib.php';

try {
    $config = auth_config();
    $clientId = trim((string) ($config['client_id'] ?? ''));
    $redirectUri = trim((string) ($config['redirect_uri'] ?? ''));
    if ($clientId === '' || $redirectUri !== 'https://bukwosha.ru/auth/yandex/callback.php') {
        throw new RuntimeException('OAuth configuration incomplete');
    }

    auth_start_session();
    $state = bin2hex(random_bytes(32));
    $verifier = rtrim(strtr(base64_encode(random_bytes(48)), '+/', '-_'), '=');
    $challenge = rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '=');
    $returnChoice = (string) ($_GET['return_to'] ?? 'site');

    $_SESSION['oauth_state'] = $state;
    $_SESSION['oauth_verifier'] = $verifier;
    $_SESSION['oauth_return'] = auth_return_target($returnChoice);

    $query = http_build_query([
        'response_type' => 'code',
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'scope' => 'login:info',
        'state' => $state,
        'code_challenge' => $challenge,
        'code_challenge_method' => 'S256',
    ], '', '&', PHP_QUERY_RFC3986);
    header('Cache-Control: no-store');
    header('Location: https://oauth.yandex.ru/authorize?' . $query, true, 302);
    exit;
} catch (Throwable $e) {
    error_log('[auth] start: ' . $e->getMessage());
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Вход через Яндекс пока не настроен. Попробуйте позже.';
}
