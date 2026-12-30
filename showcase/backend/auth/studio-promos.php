<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-passes.php';

// Deployment intentionally excludes *.sql. The admin setup has exactly three
// fixed statements. test-studio-promos.php checks the manual migration matches.
const STUDIO_PROMO_SQL = [
<<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_studio_promos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code_hash CHAR(64) NOT NULL UNIQUE,
    label VARCHAR(80) NOT NULL,
    gift_days SMALLINT UNSIGNED NOT NULL,
    use_limit SMALLINT UNSIGNED NOT NULL,
    used_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    target_id BIGINT UNSIGNED NULL,
    admin_id BIGINT UNSIGNED NULL,
    enabled TINYINT UNSIGNED NOT NULL DEFAULT 1,
    created_at BIGINT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    FOREIGN KEY (target_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES bukwosha_auth_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_studio_redemptions (
    promo_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (promo_id, user_id),
    FOREIGN KEY (promo_id) REFERENCES bukwosha_studio_promos(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_studio_promo_attempts (
    user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    attempts TINYINT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    INDEX promo_attempts_expiry (expires_at),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL,
];

function studio_promos_ready(PDO $db): bool
{
    try {
        $db->query('SELECT p.id, r.promo_id, a.attempts, g.revision FROM bukwosha_studio_promos p,
            bukwosha_studio_redemptions r, bukwosha_studio_promo_attempts a, bukwosha_studio_passes g WHERE 1=0');
        return true;
    } catch (PDOException $e) {
        if ($e->getCode() === '42S02' || str_contains($e->getMessage(), 'no such table')) return false;
        throw $e;
    }
}

function studio_promos_list(PDO $db): array
{
    $now = time();
    $rows = studio_query($db, 'SELECT id,label,gift_days,use_limit,used_count,target_id,created_at,expires_at,
        (enabled=1 AND expires_at>? AND used_count<use_limit) AS available
        FROM bukwosha_studio_promos ORDER BY available DESC, id DESC', [$now]);
    $items = [];
    $finished = 0;
    foreach ($rows as $row) {
        $active = (bool)$row['available'];
        if (!$active && ++$finished > 50) break;
        $items[] = [
            'id'=>(int)$row['id'], 'label'=>$row['label'], 'days'=>(int)$row['gift_days'],
            'limit'=>(int)$row['use_limit'], 'used'=>(int)$row['used_count'], 'expiresAt'=>(int)$row['expires_at'],
            'active'=>$active, 'targetId'=>(int)$row['target_id'], 'createdAt'=>(int)$row['created_at'],
        ];
    }
    return ['ready'=>true, 'items'=>$items, 'now'=>$now];
}

function studio_promos_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    $action = $request['action'] ?? null;
    if (!in_array($action, ['promos.list','promos.setup','promos.disable','promos.create'], true)) {
        throw new StudioError('invalid', 400);
    }
    if ($action === 'promos.setup') {
        if (count($request) !== 1) throw new StudioError('invalid', 400);
        foreach (STUDIO_PROMO_SQL as $sql) {
            if ($db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
                $sql = str_replace('BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY', 'INTEGER PRIMARY KEY AUTOINCREMENT', $sql);
                $sql = preg_replace(['~ ENGINE=InnoDB[^;]+;~', '~^ +INDEX .*,$~m'], [';', ''], $sql);
            }
            $db->exec($sql);
        }
    }
    if (!studio_promos_ready($db)) {
        if ($action === 'promos.list') return ['ready'=>false, 'items'=>[], 'now'=>time()];
        throw new StudioError('setup', 503);
    }
    if ($action === 'promos.create') {
        $label = studio_text($request['label'] ?? null, 2, 80);
        $days = $request['days'] ?? null;
        $limit = $request['limit'] ?? null;
        $valid = $request['validDays'] ?? null;
        $target = $request['targetId'] ?? null;
        if (!is_int($days) || $days < 1 || $days > 365 || !is_int($limit) || $limit < 1 || $limit > 1000
            || !is_int($valid) || $valid < 1 || $valid > 365 || !is_int($target) || ($target && $limit !== 1)) {
            throw new StudioError('invalid', 400);
        }
        if ($target && !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?',
            [studio_passes_id($target)])->fetchColumn()) throw new StudioError('missing', 404);
        $token = 'BW' . strtoupper(bin2hex(random_bytes(16)));
        $code = 'BW-' . implode('-', str_split(substr($token, 2), 4));
        $now = time();
        studio_query($db, 'INSERT INTO bukwosha_studio_promos
            (code_hash,label,gift_days,use_limit,target_id,admin_id,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?)',
            [hash('sha256', $token),$label,$days,$limit,$target ?: null,$user,$now,$now + $valid * 86400]);
        $id = (int)$db->lastInsertId();
        return ['code'=>$code, 'changedId'=>$id] + studio_promos_list($db);
    }
    if ($action === 'promos.disable') {
        $id = studio_passes_id($request['id'] ?? null);
        $result = studio_query($db, 'UPDATE bukwosha_studio_promos SET enabled=0 WHERE id=? AND enabled=1', [$id]);
        if (!$result->rowCount()) throw new StudioError('conflict', 409);
        return ['changedId'=>$id] + studio_promos_list($db);
    }
    return studio_promos_list($db);
}

// Persist a bounded per-family window even if the following redemption fails.
// No submitted codes, browser identifiers or IPs are recorded here.
function studio_promos_attempt(PDO $db, int $user, string $lock): void
{
    $now = time();
    studio_query($db, 'DELETE FROM bukwosha_studio_promo_attempts WHERE expires_at<=?', [$now]);
    $db->beginTransaction();
    try {
        if (!studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?'.$lock, [$user])->fetchColumn()) {
            throw new StudioError('unauthorized', 401);
        }
        $count = studio_query($db, 'SELECT attempts FROM bukwosha_studio_promo_attempts WHERE user_id=?'.$lock,
            [$user])->fetchColumn();
        if ($count === false) {
            studio_query($db, 'INSERT INTO bukwosha_studio_promo_attempts (user_id,attempts,expires_at)
                VALUES (?,1,?)', [$user,$now + 600]);
        } elseif ((int)$count < 8) {
            studio_query($db, 'UPDATE bukwosha_studio_promo_attempts SET attempts=attempts+1 WHERE user_id=?', [$user]);
        } else {
            throw new StudioError('rate', 429);
        }
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

function studio_promos_family(PDO $db, int $user, array $request): array
{
    if (!studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('unauthorized', 401);
    }
    $action = $request['action'] ?? null;
    if ($action === 'status') return ['ready'=>studio_promos_ready($db)];
    if ($action !== 'redeem') throw new StudioError('invalid', 400);
    if (!studio_promos_ready($db)) throw new StudioError('setup', 503);

    $lock = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
    studio_promos_attempt($db, $user, $lock);
    $code = $request['code'] ?? '';
    if (!is_string($code) || strlen($code) > 100) throw new StudioError('code', 400);
    $code = strtoupper(preg_replace('/[-\s]/', '', $code));
    if (!preg_match('/^BW[0-9A-F]{32}$/D', $code)) throw new StudioError('code', 400);

    $db->beginTransaction();
    try {
        $row = studio_query($db, 'SELECT id,admin_id,target_id,gift_days,enabled,expires_at FROM bukwosha_studio_promos
            WHERE code_hash=?'.$lock, [hash('sha256', $code)])->fetch(PDO::FETCH_ASSOC);
        if (!$row || !$row['enabled'] || (int)$row['expires_at'] <= time()
            || ($row['target_id'] !== null && (int)$row['target_id'] !== $user)) {
            throw new StudioError('code', 409);
        }
        $id = (int)$row['id'];
        if (studio_query($db, 'SELECT 1 FROM bukwosha_studio_redemptions WHERE promo_id=? AND user_id=?'.$lock,
            [$id,$user])->fetchColumn()) throw new StudioError('used', 409);

        // Keep the lifetime quota even after an account deletion removes its personal receipt.
        $reserved = studio_query($db, 'UPDATE bukwosha_studio_promos SET used_count=used_count+1
            WHERE id=? AND enabled=1 AND expires_at>? AND used_count<use_limit', [$id,time()]);
        if (!$reserved->rowCount()) throw new StudioError('code', 409);
        $days = (int)$row['gift_days'];
        $admin = $row['admin_id'] !== null ? (int)$row['admin_id'] : null;
        $until = studio_passes_apply($db, $user, $admin, 'promo', $days, null);
        studio_query($db, 'INSERT INTO bukwosha_studio_redemptions (promo_id,user_id) VALUES (?,?)', [$id,$user]);
        $db->commit();
        return compact('days','until');
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}
