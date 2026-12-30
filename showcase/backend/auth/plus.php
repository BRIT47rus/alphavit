<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/../payment/lib.php';
require __DIR__ . '/../payment/devices.php';
require __DIR__ . '/plus-lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') auth_json(405, ['error' => 'method']);
auth_start_session();
$user = auth_require_user();
auth_require_csrf();
session_write_close();
$action = request_field('action');
$device = request_field('device_id');
$code = normalize_code(request_field('code'));
if (!in_array($action, ['load', 'enable', 'link'], true)) auth_json(400, ['error' => 'action']);
if ($action === 'link' && !$code) auth_json(400, ['error' => 'code']);
if ($action !== 'load' && !payment_device_id($device)) auth_json(400, ['error' => 'device']);
try {
    $db = auth_db();
    $db->beginTransaction();
    $result = family_plus($db, $user, $action, $device, $code);
    if ($action !== 'link') $result = family_site_gift($db, $user, $result);
    $db->commit();
    auth_json(isset($result['error']) ? 409 : 200, $result);
} catch (Throwable $e) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    error_log('[auth] subscription unavailable');
    auth_json(503, ['error' => 'unavailable']);
}
