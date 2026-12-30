<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/council-lib.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST'], true)) auth_json(405, ['error' => 'method']);

// GET always has the public, anonymous view, even when a session cookie is present.
$user = null;
$request = ['action' => 'load'];
try {
    if ($method === 'POST') {
        auth_start_session();
        $user = auth_require_user();
        auth_require_csrf();
        session_write_close();
        $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
        if ($type !== 'application/json') auth_json(415, ['error' => 'json']);
        $raw = file_get_contents('php://input', false, null, 0, 7169);
        if ($raw === false || strlen($raw) > 7168) auth_json(413, ['error' => 'size']);
        $request = json_decode($raw, true, 4);
        if (!is_array($request)) auth_json(400, ['error' => 'json']);
    }
    auth_json(200, council_dispatch(auth_db(), $user, $request, auth_config()));
} catch (CouncilError $e) {
    auth_json($e->getCode(), ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] council unavailable');
    auth_json(503, ['error' => 'unavailable']);
}
