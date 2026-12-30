<?php
declare(strict_types=1);

ini_set('display_errors', '0');

const AUTH_MAX_SNAPSHOT_BYTES = 150000;
const AUTH_ALLOWED_ORIGINS = [
    'https://bukwosha.ru',
    'https://game.bukwosha.ru',
];

function auth_config(): array
{
    static $config = null;
    if ($config === null) {
        $path = __DIR__ . '/config.php';
        if (!is_file($path)) {
            throw new RuntimeException('auth config missing');
        }
        $loaded = require $path;
        if (!is_array($loaded)) {
            throw new RuntimeException('auth config invalid');
        }
        $config = $loaded;
    }
    return $config;
}

/** Use the existing payment database credentials; OAuth secrets remain separate. */
function auth_db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $paymentConfigPath = __DIR__ . '/../payment/config.php';
        if (!is_file($paymentConfigPath)) {
            throw new RuntimeException('payment database config missing');
        }
        $config = require $paymentConfigPath;
        $dsn = 'mysql:host=' . $config['db_host'] . ';dbname=' . $config['db_name'] . ';charset=utf8mb4';
        $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function auth_start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $config = auth_config();
    session_name('bukwosha_parent');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30,
        'path' => '/',
        'domain' => (string) ($config['session_domain'] ?? '.bukwosha.ru'),
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_start();
}

function auth_json(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

/** CORS is limited to the first-party site and direct web game; never use wildcard with cookies. */
function auth_cors(): void
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && in_array($origin, AUTH_ALLOWED_ORIGINS, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        if ($origin === '' || !in_array($origin, AUTH_ALLOWED_ORIGINS, true)) {
            auth_json(403, ['error' => 'origin']);
        }
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-Bukwosha-CSRF');
        header('Access-Control-Max-Age: 600');
        http_response_code(204);
        exit;
    }
}

function auth_require_same_origin(): void
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && !in_array($origin, AUTH_ALLOWED_ORIGINS, true)) {
        auth_json(403, ['error' => 'origin']);
    }
}

function auth_csrf_token(): string
{
    if (!isset($_SESSION['csrf']) || !is_string($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function auth_require_user(): int
{
    $id = $_SESSION['auth_user_id'] ?? null;
    if (!is_int($id) && !(is_string($id) && ctype_digit($id))) {
        auth_json(401, ['error' => 'unauthorized']);
    }
    return (int) $id;
}

function auth_require_csrf(): void
{
    auth_require_same_origin();
    $provided = (string) ($_SERVER['HTTP_X_BUKWOSHA_CSRF'] ?? '');
    $expected = (string) ($_SESSION['csrf'] ?? '');
    if ($provided === '' || $expected === '' || !hash_equals($expected, $provided)) {
        auth_json(403, ['error' => 'csrf']);
    }
}

function auth_destroy_session(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => true,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    }
    session_destroy();
}

function auth_yandex_request(string $url, array $options = []): array
{
    if (!function_exists('curl_init')) {
        throw new RuntimeException('curl unavailable');
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, $options + [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    if (!is_string($raw) || $status < 200 || $status >= 300) {
        error_log('[auth] Yandex request failed: HTTP ' . $status . ' ' . $error);
        throw new RuntimeException('Yandex request failed');
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        throw new RuntimeException('Yandex response invalid');
    }
    return $data;
}

/** The OAuth return location is selected from fixed values, never an arbitrary URL. */
function auth_return_target(string $choice): string
{
    return match ($choice) {
        'game' => 'https://game.bukwosha.ru/parents?account=linked',
        default => 'https://bukwosha.ru/roditelyam/?account=linked#login',
    };
}

/** Exclude subscription credentials and all other non-game data from server saves. */
function auth_sanitize_snapshot(mixed $candidate): ?array
{
    if (!is_array($candidate) || !isset($candidate['data']) || !is_array($candidate['data'])) {
        return null;
    }
    $data = [];
    foreach ($candidate['data'] as $key => $value) {
        if (!is_string($key) || !str_starts_with($key, '@alphabet_') || !is_string($value)) {
            continue;
        }
        if (
            str_starts_with($key, '@alphabet_subscription_')
            || str_starts_with($key, '@alphabet_vocab_custom')
            || $key === '@alphabet_reset_at'
        ) {
            continue;
        }
        $data[$key] = $value;
    }
    $snapshot = [
        'v' => 1,
        // Timestamp is server-owned; clients cannot pin a future save to win sync conflicts.
        'savedAt' => (int) floor(microtime(true) * 1000),
        'data' => $data,
    ];
    if (isset($candidate['resetAt']) && is_numeric($candidate['resetAt'])) {
        $snapshot['resetAt'] = max(0, (int) $candidate['resetAt']);
    }
    $json = json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if (!is_string($json) || strlen($json) > AUTH_MAX_SNAPSHOT_BYTES) {
        return null;
    }
    return $snapshot;
}
