<?php
declare(strict_types=1);

// The caller holds the matching paid_users row lock until commit.
function payment_device_id(string $device): bool
{
    return (bool) preg_match('/^(?:[0-9a-f]{32}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/iD', $device);
}

function payment_device(PDO $db, string $code, string $device, bool $activate): string
{
    if (!payment_device_id($device)) return 'unknown';
    $st = $db->prepare('SELECT device_id FROM device_activations WHERE access_code = ?');
    $st->execute([$code]);
    $devices = $st->fetchAll(PDO::FETCH_COLUMN);
    if (in_array(strtolower($device), array_map('strtolower', $devices), true)) return 'enabled';
    if (count($devices) >= MAX_DEVICES_PER_CODE) return 'limit';
    if (!$activate) return 'available';
    $db->prepare('INSERT INTO device_activations (access_code, device_id) VALUES (?, ?)')->execute([$code, $device]);
    return 'enabled';
}
