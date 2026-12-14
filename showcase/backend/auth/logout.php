<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

auth_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    auth_json(405, ['error' => 'method']);
}
auth_start_session();
auth_require_user();
auth_require_csrf();
auth_destroy_session();
auth_json(200, ['ok' => true]);
