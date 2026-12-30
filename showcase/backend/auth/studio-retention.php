<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-stats.php';

// Called only for a validated, permitted presence signal. The browser never
// supplies a registration date, family key or counter. D0 enrolls the cabinet.
function studio_retention_visit(PDO $db, int $user, int $now): void
{
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $stamp = $mysql ? 'UNIX_TIMESTAMP(created_at)' : "CAST(strftime('%s',created_at) AS INTEGER)";
    try {
        $row = studio_query($db, "SELECT $stamp AS registered, account_key FROM bukwosha_auth_users WHERE id=?", [$user])->fetch();
    } catch (PDOException $e) {
        // Never substitute a predictable numeric ID for a missing random key.
        if ($e->getCode() === '42S22' || str_contains($e->getMessage(), 'no such column')) return;
        throw $e;
    }
    if (!$row || !$row['account_key'] || (int)$row['registered'] > $now || (int)$row['registered'] <= $now - 8 * 86400) return;

    $start = studio_stats_date((int)$row['registered'])->setTime(0,0);
    $age = $start->diff(studio_stats_date($now))->days;
    if (!in_array($age, [0,1,7], true)) return;
    $date = $start->format('Y-m-d');
    $key = static fn(int $day) => hash('sha256', "family_d$day:$date:" . $row['account_key']);
    $token = $key($age);
    // Nothing to write on ordinary heartbeats. D1/D7 require prior enrollment,
    // including across deployment, opt-out or a quiet day with no stats.
    $lookup = 'SELECT expires_at FROM bukwosha_studio_dedup WHERE token=?';
    if (studio_query($db, $lookup, [$token])->fetchColumn()) return;
    if ($age && (int)studio_query($db, $lookup, [$key(0)])->fetchColumn() <= $now) return;

    $expiry = $start->modify($age === 1 ? '+2 days' : '+8 days')->getTimestamp();
    $claim = ($mysql ? 'INSERT IGNORE' : 'INSERT OR IGNORE')
        . ' INTO bukwosha_studio_dedup (token,expires_at) VALUES (?,?)';
    $db->beginTransaction();
    try {
        // The unique token settles races between devices. The anonymous total
        // always belongs to the registration date, even for later returns.
        if (studio_query($db, $claim, [$token,$expiry])->rowCount()) {
            studio_stats_add($db, $date, 'family_d'.$age);
        }
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}
