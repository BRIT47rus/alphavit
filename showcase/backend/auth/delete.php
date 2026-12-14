<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

auth_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    auth_json(405, ['error' => 'method']);
}
auth_start_session();
$userId = auth_require_user();
auth_require_csrf();

try {
    $stmt = auth_db()->prepare('DELETE FROM bukwosha_auth_users WHERE id = ?');
    $stmt->execute([$userId]); // Cloud save is removed by ON DELETE CASCADE.
    auth_destroy_session();
    auth_json(200, ['ok' => true]);
} catch (Throwable $e) {
    error_log('[auth] delete: ' . $e->getMessage());
    auth_json(500, ['error' => 'server']);
}
