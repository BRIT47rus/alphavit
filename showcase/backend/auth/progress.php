<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

auth_cors();
auth_start_session();
$userId = auth_require_user();
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? '');

try {
    $pdo = auth_db();
    if ($method === 'GET') {
        $stmt = $pdo->prepare('SELECT snapshot_json FROM bukwosha_auth_progress WHERE user_id = ? LIMIT 1');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();
        $snapshot = $row ? json_decode((string) $row['snapshot_json'], true) : null;
        if ($row && !is_array($snapshot)) {
            throw new RuntimeException('Stored save is invalid');
        }
        auth_json(200, ['snapshot' => $snapshot]);
    }

    if ($method !== 'POST') {
        auth_json(405, ['error' => 'method']);
    }
    auth_require_csrf();
    $length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($length <= 0 || $length > AUTH_MAX_SNAPSHOT_BYTES + 2048) {
        auth_json(413, ['error' => 'size']);
    }
    $raw = file_get_contents('php://input');
    $decoded = is_string($raw) ? json_decode($raw, true) : null;
    $snapshot = auth_sanitize_snapshot($decoded);
    if ($snapshot === null) {
        auth_json(400, ['error' => 'snapshot']);
    }
    $json = json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if (!is_string($json)) {
        auth_json(400, ['error' => 'snapshot']);
    }
    $stmt = $pdo->prepare(
        'INSERT INTO bukwosha_auth_progress (user_id, snapshot_json, saved_at) VALUES (?, ?, ?) '
        . 'ON DUPLICATE KEY UPDATE snapshot_json = VALUES(snapshot_json), saved_at = VALUES(saved_at)'
    );
    $stmt->execute([$userId, $json, $snapshot['savedAt']]);
    auth_json(200, ['savedAt' => $snapshot['savedAt']]);
} catch (Throwable $e) {
    error_log('[auth] progress: ' . $e->getMessage());
    auth_json(500, ['error' => 'server']);
}
