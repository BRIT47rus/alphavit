<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/family-lib.php';

try {
    studio_require_post();
    auth_start_session();
    $user = auth_require_user();
    auth_require_csrf();
    session_write_close();
    $request = studio_request(2048);
    auth_json(200, family_settings(auth_db(), $user, $request));
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error'=>$e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] family settings unavailable');
    auth_json(503, ['error'=>'unavailable']);
}
