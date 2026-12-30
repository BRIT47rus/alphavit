<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-passes.php';

// A family card needs dates, never identity fields or the contents of a save.
function studio_families_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    if (($request['action'] ?? '') !== 'passes.detail' || count($request) !== 2) {
        throw new StudioError('invalid', 400);
    }
    $id = studio_passes_id($request['id'] ?? null);
    $dates = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
        ? 'UNIX_TIMESTAMP(u.created_at), UNIX_TIMESTAMP(u.last_login_at), UNIX_TIMESTAMP(p.updated_at)'
        : "strftime('%s',u.created_at), strftime('%s',u.last_login_at), strftime('%s',p.updated_at)";
    $row = studio_query($db, "SELECT $dates
        FROM bukwosha_auth_users AS u LEFT JOIN bukwosha_site_progress AS p ON p.user_id=u.id
        WHERE u.id=?", [$id])->fetch(PDO::FETCH_NUM);
    if (!$row) throw new StudioError('missing', 404);
    [$registered, $lastLogin, $saved] = $row;
    return [
        'id'=>$id, 'createdAt'=>(int)$registered, 'lastLoginAt'=>(int)$lastLogin,
        'savedAt'=>$saved === null ? null : (int)$saved,
    ];
}
