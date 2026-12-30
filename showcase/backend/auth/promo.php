<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/studio-promos.php';

try {
    studio_require_post();
    auth_start_session();
    $user = auth_require_user();
    auth_require_csrf();
    session_write_close();
    $request = studio_request(512);
    if (!studio_enabled(auth_config())) {
        if (($request['action'] ?? null) === 'status') auth_json(200, ['ready'=>false]);
        throw new StudioError('setup', 503);
    }
    auth_json(200, studio_promos_family(auth_db(), $user, $request));
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error'=>$e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] promo unavailable');
    auth_json(503, ['error'=>'unavailable']);
}
