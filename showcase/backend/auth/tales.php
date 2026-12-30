<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/studio-tales.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') auth_json(405, ['error' => 'invalid']);
try {
    auth_json(200, studio_tales_public(studio_enabled(auth_config()) ? auth_db() : null, $_GET));
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] public tales unavailable');
    auth_json(503, ['error' => 'unavailable']);
}
