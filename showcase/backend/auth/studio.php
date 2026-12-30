<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/studio-lib.php';

try {
    studio_require_post();
    auth_start_session();
    $user = auth_require_user();
    auth_require_csrf();
    session_write_close();
    // 70,000 UTF-8 characters and the JSON envelope of a story draft.
    $request = studio_request(327680);
    auth_json(200, studio_dispatch(auth_db(), $user, $request, auth_config()));
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] studio unavailable');
    auth_json(503, ['error' => 'unavailable']);
}
