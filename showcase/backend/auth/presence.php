<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require_once __DIR__ . '/studio-stats.php';

try {
    studio_require_post();
    $config = auth_config();
    if (studio_tracking($config) && ($_SERVER['HTTP_DNT'] ?? '') !== '1' && ($_SERVER['HTTP_SEC_GPC'] ?? '') !== '1') {
        $request = studio_request(512);
        $user = null;
        // Guests do not need a PHP session. Never accept a user ID from JS.
        if (!empty($_COOKIE['bukwosha_parent'])) {
            auth_start_session();
            if (isset($_SESSION['auth_user_id'])) {
                $user = auth_require_user();
                auth_require_csrf();
            }
            session_write_close();
        }
        studio_stats_signal(auth_db(), $user, $request, $config);
    }
    http_response_code(204);
    header('Cache-Control: no-store');
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    auth_json(503, ['error' => 'unavailable']);
}
