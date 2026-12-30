<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';
require_once __DIR__ . '/council-lib.php';

// An inventory for the owner's manual checks. No setup queries or cleanup on read.
function studio_summary_modules(PDO $db, array $config): array
{
    $groups = [
        'cloud' => ['bukwosha_site_progress'],
        'profiles' => ['bukwosha_family_profiles','bukwosha_family_notices','bukwosha_family_reads'],
        'payments' => ['bukwosha_account_payments','paid_users'],
        'gifts' => ['bukwosha_studio_passes'],
        'promos' => ['bukwosha_studio_promos','bukwosha_studio_redemptions','bukwosha_studio_promo_attempts'],
        'letters' => ['bukwosha_family_letters'],
        'council' => ['bukwosha_council_posts','bukwosha_council_marks'],
        'content' => ['bukwosha_studio_content'],
        'tales' => ['bukwosha_studio_tales'],
        'online' => ['bukwosha_studio_presence'],
        'stats' => ['bukwosha_studio_daily','bukwosha_studio_dedup'],
    ];
    $names = array_merge(...array_values($groups));
    $sql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
        ? 'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME'
        : "SELECT name FROM sqlite_master WHERE type='table' AND name";
    $found = studio_query($db, $sql.' IN ('.implode(',', array_fill(0,count($names),'?')).')', $names)
        ->fetchAll(PDO::FETCH_COLUMN);
    $modules = [];
    foreach ($groups as $key=>$tables) {
        $modules[$key] = array_diff($tables, $found) ? 'missing' : 'ready';
    }
    if ($modules['council'] === 'ready' && !council_moderators($db, $config)) $modules['council'] = 'disabled';
    if ($modules['online'] === 'ready' && !studio_tracking($config)) $modules['online'] = 'disabled';
    foreach (['gifts'=>'payments','promos'=>'gifts','letters'=>'profiles','stats'=>'online'] as $name=>$depends) {
        if ($modules[$name] === 'ready' && $modules[$depends] !== 'ready') $modules[$name] = 'waiting';
    }
    return $modules;
}

// Count only families enrolled by an actual D0 signal. A day with zero
// returns is meaningful only once the entire target day (Moscow) has ended.
function studio_summary_retention(PDO $db, int $asOf): array
{
    $today = (new DateTimeImmutable('@'.$asOf))->setTimezone(new DateTimeZone('Europe/Moscow'))->setTime(0,0);
    $first = $today->modify('-29 days')->format('Y-m-d');
    $limits = ['d1'=>$today->modify('-2 days')->format('Y-m-d'), 'd7'=>$today->modify('-8 days')->format('Y-m-d')];
    $rows = studio_query($db, "SELECT counted_on, counter, total FROM bukwosha_studio_daily
        WHERE counted_on BETWEEN ? AND ? AND counter IN ('family_d0','family_d1','family_d7')", [$first,$limits['d1']]);
    $totals = ['d1'=>['families'=>0,'returned'=>0], 'd7'=>['families'=>0,'returned'=>0]];
    foreach ($rows as $row) {
        foreach ($limits as $day=>$last) {
            if ($row['counted_on'] > $last) continue;
            if ($row['counter'] === 'family_d0') $totals[$day]['families'] += (int)$row['total'];
            if ($row['counter'] === 'family_'.$day) $totals[$day]['returned'] += (int)$row['total'];
        }
    }
    return $totals;
}

function studio_summary_numbers(PDO $db, array $modules, int $asOf): array
{
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    // Bind seconds as integers so comparisons work identically for SQLite expressions.
    $query = static function (string $sql, array $times) use ($db): array {
        $stmt = $db->prepare($sql);
        foreach ($times as $i=>$stamp) $stmt->bindValue($i+1,$stamp,PDO::PARAM_INT);
        $stmt->execute();
        return array_map('intval', $stmt->fetch(PDO::FETCH_NUM));
    };
    $week = 7 * 86400;
    $month = 30 * 86400;
    $stamp = $mysql ? 'UNIX_TIMESTAMP(created_at)' : "CAST(strftime('%s',created_at) AS INTEGER)";
    // Rolling periods of equal duration ending at the same second as the report.
    [$accounts,$seven,$fourteen,$thirty,$sixty] = $query(
        "SELECT COUNT(*), SUM(stamp > ?), SUM(stamp > ?), SUM(stamp > ?), SUM(stamp > ?)
         FROM (SELECT $stamp AS stamp FROM bukwosha_auth_users) u WHERE stamp <= ?",
        [$asOf-$week,$asOf-2*$week,$asOf-$month,$asOf-2*$month,$asOf]);
    $registrations = [
        ['days'=>7,'current'=>$seven,'previous'=>$fourteen-$seven],
        ['days'=>30,'current'=>$thirty,'previous'=>$sixty-$thirty],
    ];
    $saved = $paid = $expiring = $gifts = $converted = $retention = null;
    if ($modules['stats'] === 'ready') {
        try {
            $retention = studio_summary_retention($db, $asOf);
        } catch (PDOException $e) {
            // Partial installations should still show the core family totals.
        }
    }
    if ($modules['cloud'] === 'ready') {
        $saved = (int)$db->query('SELECT COUNT(*) FROM bukwosha_site_progress')->fetchColumn();
    }
    if ($modules['payments'] === 'ready') {
        // Use the latest confirmed, linked expiry per cabinet. Comparing DATETIME directly
        // keeps lifetime entitlements beyond the 32-bit Unix timestamp range.
        $date = $mysql ? 'FROM_UNIXTIME(?)' : '?';
        $payments = "SELECT a.user_id, MAX(p.expires_at) AS paid_until FROM bukwosha_account_payments a
            JOIN paid_users p ON a.payment_id=p.yookassa_payment_id
            WHERE p.status='paid' AND p.access_code IS NOT NULL AND p.expires_at > $date GROUP BY a.user_id";
        [$paid,$expiring] = $query("SELECT COUNT(*), SUM(paid_until <= $date) FROM ($payments) active_payments",
            [$asOf+$week,$asOf]);
        // A confirmed payment after registration counts once, even after expiry.
        // A linked code purchased before signup is not a conversion.
        try {
            $cutoff = $mysql ? 'FROM_UNIXTIME(?)' : "datetime(?, 'unixepoch')";
            [$converted] = $query("SELECT COUNT(DISTINCT u.id) FROM bukwosha_auth_users u
                JOIN bukwosha_account_payments a ON a.user_id=u.id
                JOIN paid_users p ON a.payment_id=p.yookassa_payment_id
                WHERE p.status='paid' AND p.access_code IS NOT NULL AND p.paid_at>=u.created_at
                AND p.paid_at<=$cutoff", [$asOf]);
        } catch (PDOException $e) {
            // Payment history needs paid_at. Older schemas can still report access.
        }
        if ($modules['gifts'] === 'ready') {
            // family_site_gift gives precedence to active payments, including renewals.
            [$gifts] = $query("SELECT COUNT(*) FROM bukwosha_studio_passes g
                LEFT JOIN ($payments) p ON p.user_id=g.user_id
                WHERE p.user_id IS NULL AND g.starts_at<=? AND g.ends_at>?
                AND g.revision=(SELECT MAX(revision) FROM bukwosha_studio_passes x WHERE x.user_id=g.user_id)",
                [$asOf,$asOf,$asOf]);
        }
    }
    return compact('asOf','accounts','saved','paid','expiring','gifts','registrations','modules','converted','retention');
}

function studio_summary_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    if ($request !== ['action'=>'summary.load']) throw new StudioError('invalid', 400);
    return studio_summary_numbers($db, studio_summary_modules($db, $config), time());
}
