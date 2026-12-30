<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/theatre-lib.php';

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '')==='GET') auth_json(200,theatre_public(auth_db()));
    studio_require_post();
    $raw=file_get_contents('php://input',false,null,0,THEATRE_LIMIT+1);
    if ($raw===false || strlen($raw)>THEATRE_LIMIT) throw new StudioError('size',413);
    $request=theatre_decode($raw);
    if (($request['action'] ?? '')==='count') {
        // No session creation, account lookup or identifying fields for aggregate totals.
        auth_json(200,theatre_count(auth_db(),$request,auth_config()));
    }
    auth_start_session();
    $user=auth_require_user();
    auth_require_csrf();
    session_write_close();
    auth_json(200,theatre_dispatch(auth_db(),$user,$request));
} catch (StudioError $e) {
    auth_json($e->getCode(),['error'=>$e->getMessage()]);
} catch (Throwable $e) {
    error_log('[auth] theatre unavailable');
    auth_json(503,['error'=>'unavailable']);
}
