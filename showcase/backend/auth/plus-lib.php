<?php
declare(strict_types=1);

// No checkout reference, e-mail, receipt or code is returned to the account UI.
// Only webhook-confirmed paid_users records can grant paid access. Lock on activation.
function family_plus(PDO $db, int $user, string $action, string $device, ?string $code): array
{
    $link = $action === 'link';
    $lock = $action !== 'load';
    $sql = "SELECT p.access_code, p.yookassa_payment_id, UNIX_TIMESTAMP(p.expires_at) AS expiry,
                   (p.expires_at > NOW()) AS active
            FROM paid_users p ";
    $sql .= $link
        ? "WHERE p.access_code = ? AND p.expires_at > NOW() "
        : "JOIN bukwosha_account_payments a ON a.payment_id = p.yookassa_payment_id WHERE a.user_id = ? ";
    $sql .= "AND p.status = 'paid' AND p.access_code IS NOT NULL ORDER BY p.expires_at DESC LIMIT 1";
    $st = $db->prepare($sql . ($lock ? ' FOR UPDATE' : ''));
    $st->execute([$link ? $code : $user]);
    $row = $st->fetch();
    if (!$row) return $link ? ['error' => 'code'] : ['active' => false];
    if ($link) {
        $id = $row['yookassa_payment_id'];
        if (!$id) return ['error' => 'unlinked'];
        $owner = $db->prepare('SELECT user_id FROM bukwosha_account_payments WHERE payment_id = ? FOR UPDATE');
        $owner->execute([$id]);
        $old = $owner->fetchColumn();
        if ($old !== false && (int) $old !== $user) return ['error' => 'linked'];
        if ($old === false) {
            $db->prepare('INSERT INTO bukwosha_account_payments (payment_id, user_id) VALUES (?, ?)')->execute([$id, $user]);
        }
    }
    $active = (bool) $row['active'];
    return [
        'active' => $active,
        'expiresAt' => (int) $row['expiry'] * 1000,
        'device' => $active ? payment_device($db, $row['access_code'], $device, $lock) : null,
    ];
}

// A signed-in website gift is never an activation code and is not cached on a device.
// A valid payment always keeps its own device checks, even if the dates overlap.
function family_site_gift(PDO $db, int $user, array $paid): array
{
    if (isset($paid['error'])) return $paid;
    try {
        $statement = $db->prepare('SELECT starts_at, ends_at FROM bukwosha_studio_passes
            WHERE user_id=? ORDER BY revision DESC LIMIT 1');
        $statement->execute([$user]);
        $row = $statement->fetch(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
        // The subscription service must work during a staged rollout before SQL import.
        if ($e->getCode() === '42S02' || str_contains($e->getMessage(), 'no such table')) return $paid;
        throw $e;
    }
    $now = time();
    if (!empty($paid['active'])) {
        $until = (int)($row['ends_at'] ?? 0) * 1000;
        // A promised gift must not lift the device limit or move the paid expiry.
        return $until > max($now * 1000, (int)($paid['expiresAt'] ?? 0))
            ? $paid + ['giftScheduled'=>true, 'giftExpiresAt'=>$until] : $paid;
    }
    if (!$row || (int)$row['starts_at'] > $now || (int)$row['ends_at'] <= $now) return $paid;
    $expires = (int)$row['ends_at'] * 1000;
    return ['active'=>true, 'device'=>'enabled', 'expiresAt'=>$expires,
        'giftActive'=>true, 'giftExpiresAt'=>$expires];
}
