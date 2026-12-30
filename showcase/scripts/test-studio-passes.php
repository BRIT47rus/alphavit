<?php
declare(strict_types=1);
// php showcase/scripts/test-studio-passes.php — no host, credentials or real payments.
require_once __DIR__ . '/../backend/auth/studio-passes.php';
require_once __DIR__ . '/../backend/auth/plus-lib.php';
require_once __DIR__ . '/../backend/payment/devices.php';

function check_pass(bool $value, string $message): void
{
    if (!$value) throw new RuntimeException($message);
}

$db = new PDO('sqlite::memory:');
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$db->sqliteCreateFunction('NOW', static fn() => time());
$db->sqliteCreateFunction('UNIX_TIMESTAMP', static fn($n) => $n);
$db->exec('PRAGMA foreign_keys=ON;
    CREATE TABLE bukwosha_auth_users(id INTEGER PRIMARY KEY);
    CREATE TABLE bukwosha_account_payments(payment_id TEXT PRIMARY KEY, user_id INTEGER);
    CREATE TABLE paid_users(access_code TEXT, yookassa_payment_id TEXT, status TEXT, expires_at INTEGER);
    CREATE TABLE device_activations(access_code TEXT, device_id TEXT, UNIQUE(access_code, device_id))');
for ($id = 1; $id <= 22; $id++) $db->exec("INSERT INTO bukwosha_auth_users VALUES ($id)");
$paidUntil = time() + 2 * 86400;
$expired = time() - 10;
$db->exec("INSERT INTO paid_users VALUES
    ('secret','payment-a','paid',$paidUntil),
    ('unavailable','payment-b','pending',4070908800),
    ('old','payment-c','paid',$expired),
    ('lifetime','payment-d','paid',4070908800);
    INSERT INTO bukwosha_account_payments VALUES ('payment-a',3),('payment-b',3),('payment-c',4),('payment-d',5);
    INSERT INTO device_activations VALUES ('secret','dev1'), ('secret','dev2'), ('secret','dev3')");
$snapshot = static fn() => array_map(static fn($table) => $db->query("SELECT * FROM $table")->fetchAll(),
    ['paid_users','bukwosha_account_payments','device_activations']);
$original = $snapshot();
$load = static fn(int $id) => family_site_gift($db,$id,family_plus($db,$id,'load',str_repeat('a',32),null));
check_pass(!$load(2)['active'] && $load(3)['device'] === 'limit', 'before migration');
$sql = file_get_contents(__DIR__ . '/../backend/auth/studio-passes.sql');
$db->exec(preg_replace('/ ENGINE=InnoDB[^;]+;/', ';', $sql));
$config = ['site_admin_ids'=>[1,99], 'moderator_ids'=>[2]];
$call = static fn(array $r, int $admin=1) => studio_dispatch($db,$admin,$r,$config);
$error = static function (string $expected, array $r, int $admin=1) use ($call, $db): void {
    try {
        $call($r,$admin);
        throw new RuntimeException('Expected '.$expected);
    } catch (StudioError $e) {
        check_pass($e->getMessage() === $expected && !$db->inTransaction(), 'error '.$expected);
    }
};
$list = ['action'=>'passes.list'];
$grant = ['action'=>'passes.grant','id'=>2,'revision'=>0,'days'=>7];
$revoke = ['action'=>'passes.revoke','id'=>2,'revision'=>2];
$history = ['action'=>'passes.history','id'=>2];
foreach ([$list,$grant,$history,$revoke] as $action) {
    $error('forbidden',$action,2);
    $error('forbidden',$action,99);
}
foreach ([0,366,-1,'5',1.2,null] as $days) $error('invalid',['days'=>$days]+$grant);
foreach ([0,-1,'1',1.1] as $id) $error('invalid',['id'=>$id]+$list);
$error('invalid',['revision'=>null]+$grant);
$error('missing',['id'=>24]+$grant);
$error('conflict',['revision'=>0]+$revoke);
$page = $call($list);
check_pass($page['more'] && array_column($page['items'],'id') === range(22,3), 'first page');
check_pass(array_column($call($list+['before'=>3])['items'],'id') === [2,1], 'second page');
check_pass($call($list+['id'=>23])['items'] === [], 'unknown family');
$item = $call($list+['id'=>3])['items'][0];
check_pass($item === ['id'=>3,'revision'=>0,'paidUntil'=>$paidUntil,'devices'=>3,
    'giftFrom'=>0,'giftUntil'=>0], 'safe paid status and devices only');
$result = $call($grant);
$gift = $result['items'][0];
check_pass($gift['revision'] === 1 && $gift['giftUntil'] === $gift['giftFrom']+7*86400, 'grant duration');
check_pass($load(2) === ['active'=>true,'device'=>'enabled','expiresAt'=>$gift['giftUntil']*1000,
    'giftActive'=>true,'giftExpiresAt'=>$gift['giftUntil']*1000] && !$load(6)['active'], 'website access by family');
$error('conflict',$grant);
$extension = $call(['revision'=>1,'days'=>2]+$grant)['items'][0];
check_pass($extension['giftUntil'] === $gift['giftUntil']+2*86400, 'extend from old date');
$error('conflict',['revision'=>1]+$revoke);
$receipt = $call($revoke)['items'][0];
check_pass($receipt['revision'] === 3 && !$receipt['giftUntil'] && !$load(2)['active'], 'revocation');
$log = $call($history)['history'];
check_pass(array_column($log,'action') === ['revoke','extend','grant'] &&
    array_column($log,'admin') === [1,1,1] && array_column($log,'days') === [0,2,7], 'audit');
$afterPaid = $call(['id'=>3]+$grant)['items'][0];
check_pass($afterPaid['giftFrom'] === $paidUntil && $afterPaid['giftUntil'] === $paidUntil+7*86400, 'scheduled');
$scheduled = $load(3);
check_pass($scheduled['giftScheduled'] && $scheduled['giftExpiresAt'] === $afterPaid['giftUntil']*1000
    && $scheduled['expiresAt'] === $paidUntil*1000 && empty($scheduled['giftActive']), 'pending gift is separate from active payment');
check_pass($load(3)['device'] === 'limit' && !family_site_gift($db,3,['active'=>false])['active'], 'paid slots preserved');
$call(['id'=>3,'revision'=>1]+$revoke);
check_pass($load(3)['device'] === 'limit', 'revocation keeps subscription');
$call(['id'=>4]+$grant);
check_pass($load(4)['giftActive'], 'expired payment allows gift');
$db->exec("UPDATE bukwosha_studio_passes SET ends_at=$expired WHERE user_id=4");
check_pass(!$load(4)['active'], 'gift expired');
$error('lifetime',['id'=>5]+$grant);
check_pass($snapshot() === $original,'no changes to payments or activations');
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=2');
check_pass($call($history)['history'] === [],'delete family also deletes gift history');
echo "Studio family list, private billing status, gifts, revisions, expiry and audit OK\n";
