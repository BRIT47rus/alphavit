<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/site-lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') auth_json(405, ['error' => 'method']);
auth_start_session();
$user = auth_require_user();
auth_require_csrf();
session_write_close();
$raw = file_get_contents('php://input', false, null, 0, SITE_MAX_BYTES + 1024);
if (strlen($raw) >= SITE_MAX_BYTES + 1024) auth_json(413, ['error' => 'size']);
$request = json_decode($raw, true, 6);
try {
    $db = auth_db();
    if (($request['action'] ?? '') === 'load') auth_json(200, site_read($db, $user));
    $revision = $request['revision'] ?? null;
    $data = $request['data'] ?? null;
    $format = $request['format'] ?? 1;
    if (!in_array($format, [1, 2, 3, 4], true)) auth_json(400, ['error' => 'format']);
    if (is_array($data) && $format < 4 && is_int($revision) && $revision > 0) {
        $data = site_merge_legacy($data, (array) site_read($db, $user)['data'], $format);
    }
    $json = site_encode($data);
    if (($request['action'] ?? '') !== 'save' || !is_int($revision) || $revision < 0 || $json === null) {
        auth_json(400, ['error' => 'snapshot']);
    }
    if (!site_save($db, $user, $revision, $json)) auth_json(409, ['error' => 'conflict']);
    auth_json(200, ['revision' => $revision + 1]);
} catch (Throwable $e) {
    error_log('[auth] site progress unavailable');
    auth_json(503, ['error' => 'unavailable']);
}
