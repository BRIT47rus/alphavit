<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require_once __DIR__ . '/studio-stats.php';

// Anonymous totals only. No PHP session or visitor token, including for members.
try {
    studio_require_post();
    $config = auth_config();
    if (studio_tracking($config) && ($_SERVER['HTTP_DNT'] ?? '') !== '1' && ($_SERVER['HTTP_SEC_GPC'] ?? '') !== '1') {
        studio_learning_record(auth_db(), studio_request(96), time());
    }
    http_response_code(204);
    header('Cache-Control: no-store');
} catch (StudioError $e) {
    auth_json($e->getCode(), ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    auth_json(503, ['error' => 'unavailable']);
}
