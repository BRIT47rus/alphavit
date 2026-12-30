<?php
declare(strict_types=1);

// No checkout reference, e-mail, receipt or code is returned to the account UI.
// Only webhook-confirmed paid_users records can grant access. Lock on activation.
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
