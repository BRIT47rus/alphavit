<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';
require_once __DIR__ . '/../payment/lib.php';

function studio_passes_id(mixed $id): int
{
    if (!is_int($id) || $id < 1 || $id > 9007199254740991) throw new StudioError('invalid', 400);
    return $id;
}

// Expose only account numbers, dates and counts for the same latest paid code
// as family_plus(). Limit the candidate accounts before joining payment records.
function studio_passes_list(PDO $db, ?int $id, ?int $before = null): array
{
    $where = $id !== null ? 'WHERE id=?' : ($before !== null ? 'WHERE id<?' : '');
    $params = $where ? [$id ?? $before] : [];
    $expiry = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
        ? 'UNIX_TIMESTAMP(NOW()) + TIMESTAMPDIFF(SECOND,NOW(),p.expires_at)' : 'p.expires_at';
    $rows = studio_query($db, "SELECT u.id, g.revision, g.starts_at, g.ends_at,
        $expiry AS paid_until,
        (SELECT COUNT(*) FROM device_activations d WHERE d.access_code=p.access_code) AS device_count
        FROM (SELECT id FROM bukwosha_auth_users $where ORDER BY id DESC LIMIT 21) u
        LEFT JOIN paid_users p ON p.yookassa_payment_id=(
            SELECT pp.yookassa_payment_id FROM bukwosha_account_payments a
            JOIN paid_users pp ON pp.yookassa_payment_id=a.payment_id
            WHERE a.user_id=u.id AND pp.status='paid' AND pp.access_code IS NOT NULL
            ORDER BY pp.expires_at DESC LIMIT 1)
        LEFT JOIN bukwosha_studio_passes g ON g.user_id=u.id AND g.revision=(
            SELECT MAX(v.revision) FROM bukwosha_studio_passes v WHERE v.user_id=u.id)
        ORDER BY u.id DESC", $params)->fetchAll(PDO::FETCH_ASSOC);
    $items = [];
    foreach (array_slice($rows, 0, 20) as $row) {
        $items[] = [
            'id' => (int) $row['id'], 'revision' => (int) $row['revision'],
            'paidUntil' => (int) $row['paid_until'], 'devices' => (int) $row['device_count'],
            'giftFrom' => (int) $row['starts_at'], 'giftUntil' => (int) $row['ends_at'],
        ];
    }
    return ['items'=>$items, 'more'=>count($rows) > 20, 'deviceLimit'=>MAX_DEVICES_PER_CODE, 'now'=>time()];
}

// The caller owns the transaction. A claim and the resulting gift must commit
// together. Both manual and redeemed gifts serialize on the same family row.
function studio_passes_apply(PDO $db, int $id, ?int $admin, string $action, int $days, ?int $revision): int
{
    if (!$db->inTransaction()) throw new LogicException('A gift requires a transaction');
    if (!in_array($action, ['grant','revoke','promo'], true)
        || ($action === 'revoke' ? $days !== 0 : $days < 1 || $days > 365)) throw new StudioError('invalid', 400);
    $lock = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
    if (!studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?' . $lock, [$id])->fetchColumn()) {
        throw new StudioError('missing', 404);
    }
    $record = studio_passes_list($db, $id);
    $old = $record['items'][0];
    $now = $record['now'];
    $existing = $old['giftUntil'] > $now;
    if (($action !== 'promo' && $revision !== $old['revision']) || ($action === 'revoke' && !$existing)) {
        throw new StudioError('conflict', 409);
    }
    $operation = $action === 'grant' && $existing ? 'extend' : $action;
    $from = $until = 0;
    if ($action !== 'revoke') {
        $from = $existing ? $old['giftFrom'] : max($now, $old['paidUntil']);
        $until = max($now, $old['paidUntil'], $old['giftUntil']) + $days * 86400;
        if ($until >= 3786912000) throw new StudioError('lifetime', 409);
    }
    // A single append is both the audit entry and the new effective revision.
    studio_query($db, 'INSERT INTO bukwosha_studio_passes
        (user_id,revision,admin_id,operation,gift_days,starts_at,ends_at,issued_at) VALUES (?,?,?,?,?,?,?,?)',
        [$id,$old['revision']+1,$admin,$operation,$days,$from,$until,$now]);
    return $until;
}

function studio_passes_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    $action = $request['action'] ?? null;
    if ($action === 'passes.list') {
        $id = isset($request['id']) ? studio_passes_id($request['id']) : null;
        $before = isset($request['before']) ? studio_passes_id($request['before']) : null;
        return studio_passes_list($db, $id, $before);
    }
    $id = studio_passes_id($request['id'] ?? null);
    if ($action === 'passes.history') {
        $rows = studio_query($db, 'SELECT revision, operation, gift_days, issued_at, admin_id, ends_at
            FROM bukwosha_studio_passes WHERE user_id=? ORDER BY revision DESC LIMIT 20', [$id]);
        $history = [];
        foreach ($rows as $row) {
            $history[] = [
                'revision'=>(int)$row['revision'], 'action'=>$row['operation'], 'days'=>(int)$row['gift_days'],
                'at'=>(int)$row['issued_at'], 'admin'=>(int)$row['admin_id'], 'until'=>(int)$row['ends_at'],
            ];
        }
        return ['history'=>$history];
    }
    $grant = $action === 'passes.grant';
    $revision = $request['revision'] ?? null;
    $days = $grant ? ($request['days'] ?? null) : 0;
    if ((!$grant && $action !== 'passes.revoke') || !is_int($revision) || $revision < 0 ||
        ($grant && (!is_int($days) || $days < 1 || $days > 365))) throw new StudioError('invalid', 400);

    $db->beginTransaction();
    try {
        studio_passes_apply($db, $id, $user, $grant ? 'grant' : 'revoke', $days, $revision);
        $result = studio_passes_list($db, $id);
        $db->commit();
        return $result;
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        if ($e instanceof PDOException && (($e->errorInfo[1] ?? 0) === 1062 ||
            str_contains($e->getMessage(), 'UNIQUE constraint failed'))) throw new StudioError('conflict', 409);
        throw $e;
    }
}
