<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/studio-lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') auth_json(405, ['error' => 'invalid']);
try {
    $slot = $_GET['slot'] ?? null;
    if (!in_array($slot, STUDIO_SECTIONS, true)) throw new StudioError('invalid', 400);
    auth_json(200, ['items' => studio_enabled(auth_config()) ? studio_public(auth_db(), $slot) : []]);
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] public content unavailable');
    auth_json(503, ['error' => 'unavailable']);
}
