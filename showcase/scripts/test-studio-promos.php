<?php
declare(strict_types=1);
// Exercise the same DDL and controllers in memory. No real identities, codes, or billing.
require_once __DIR__ . '/../backend/auth/studio-promos.php';
require_once __DIR__ . '/../backend/auth/plus-lib.php';

function promo_check(bool $actual, string $what): void
{
    if (!$actual) throw new RuntimeException($what);
}

function promo_throws(PDO $db, string $expected, callable $call): void
{
    try {
        $call();
    } catch (StudioError $e) {
        promo_check($e->getMessage() === $expected && !$db->inTransaction(), "Expected $expected, got ".$e->getMessage());
        return;
    }
    throw new RuntimeException("Expected $expected");
}

$normal = static fn(string $s) => str_replace("\r", '', trim($s));
$ddl = file_get_contents(__DIR__ . '/../backend/auth/studio-promos.sql');
promo_check($normal($ddl) === $normal(implode("\n\n", STUDIO_PROMO_SQL)), 'Manual and admin setup must agree');
$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec("PRAGMA foreign_keys=ON;
    CREATE TABLE bukwosha_auth_users(id INTEGER PRIMARY KEY);
    CREATE TABLE bukwosha_account_payments(payment_id TEXT PRIMARY KEY, user_id INTEGER);
    CREATE TABLE paid_users(access_code TEXT, yookassa_payment_id TEXT, status TEXT, expires_at INTEGER);
    CREATE TABLE device_activations(access_code TEXT, device_id TEXT, UNIQUE(access_code, device_id));
    INSERT INTO bukwosha_account_payments VALUES ('owned', 3), ('lifetime',4);
    INSERT INTO device_activations VALUES ('private','test')");
$paid = time() + 10 * 86400;
$db->exec("INSERT INTO paid_users VALUES ('private','owned','paid',$paid),('private-lifetime','lifetime','paid',4070908800)");
for ($i = 1; $i < 13; ++$i) $db->exec("INSERT INTO bukwosha_auth_users VALUES ($i)");
$passSql = file_get_contents(__DIR__ . '/../backend/auth/studio-passes.sql');
$db->exec(preg_replace('~ ENGINE=InnoDB[^;]+;~', ';', $passSql));
$billing = static fn() => array_map(static fn($name) => $db->query("SELECT * FROM $name")->fetchAll(),
    ['paid_users','device_activations','bukwosha_account_payments']);
$before = $billing();
$cfg = ['site_admin_ids'=>[1,10,88], 'council_moderator_ids'=>[2]];
$admin = static fn(array $req, int $who = 1) => studio_promos_dispatch($db, $who, $req, $cfg);
$family = static fn(int $id, array $req) => studio_promos_family($db, $id, $req);
$redeem = static fn(int $user, mixed $code) => $family($user,['action'=>'redeem','code'=>$code]);
$error = static fn(string $expected, callable $op) => promo_throws($db, $expected, $op);
$list = ['action'=>'promos.list'];
$setup = ['action'=>'promos.setup'];
$status = ['action'=>'status'];
$create = ['action'=>'promos.create','label'=>'Для читателей','days'=>5,'limit'=>2,'validDays'=>30,'targetId'=>0];
$disable = ['action'=>'promos.disable','id'=>1];
$find = static fn(int $id) => array_column($admin($list)['items'], null, 'id')[$id] ?? null;
foreach ([$list,$setup,$create,$disable] as $action) {
    $error('forbidden', fn() => $admin($action,2));
    $error('forbidden', fn() => $admin($action,88));
    $error('invalid', fn() => $family(1,$action));
}
$error('unauthorized', fn() => $family(88,$status));
$error('setup', fn() => $admin($create));
$error('setup', fn() => $redeem(2,'bogus'));
$error('invalid', fn() => $admin($setup + ['sql'=>'SELECT 1']));
promo_check(!$admin($list)['ready'] && !$family(2,$status)['ready'], 'Status probes cannot create tables');
promo_check($admin($setup)['ready'] && $admin($setup)['items'] === [] && $family(2,$status)['ready'], 'Idempotent installation');
foreach (['days'=>[0,-1,366,'1',1.5], 'limit'=>[0,1001,true], 'validDays'=>[0,366,'7'],
    'label'=>['A','<b>Имя</b>',str_repeat('Ю',81)], 'targetId'=>[null,'1',-1,2]] as $field=>$invalid) {
    foreach ($invalid as $value) $error('invalid', fn() => $admin([$field=>$value]+$create));
}
$error('missing', fn() => $admin(['targetId'=>88,'limit'=>1]+$create));
$error('invalid', fn() => $admin(['id'=>'1']+$disable));
$campaign = $admin($create);
$code = $campaign['code'];
promo_check($campaign['changedId'] === 1 && preg_match('/^BW(-[A-F0-9]{4}){8}$/D', $code) === 1, 'Readable 128-bit code');
$stored = $db->query('SELECT * FROM bukwosha_studio_promos')->fetch();
$hash = hash('sha256', str_replace('-', '', $code));
promo_check($stored['code_hash'] === $hash && !str_contains(json_encode($stored),$code), 'Stored as a hash');
$view = $admin($list);
promo_check(!str_contains(json_encode($view),$code) && !str_contains(json_encode($view),$hash)
    && $view['items'][0]['active'] && $view['items'][0]['targetId'] === 0
    && $view['items'][0]['expiresAt'] === $view['items'][0]['createdAt'] + 30 * 86400, 'Public shape of the admin list');
$first = $redeem(2,"  ".strtolower(str_replace('-',' ',$code))."\n");
promo_check(array_keys($first) === ['days','until'] && $first['days'] === 5
    && abs($first['until']-time()-5*86400) < 3, 'No internal identifiers in the response');
$gift = family_site_gift($db,2,['active'=>false]);
promo_check($gift['giftActive'] && $gift['expiresAt'] === $first['until'] * 1000, 'Website gift enabled');
$error('used', fn() => $redeem(2,$code));
$error('lifetime', fn() => $redeem(4,$code));
promo_check($find(1)['used'] === 1, 'Errors preserve remaining quota');
$second = $redeem(3,$code);
promo_check($second['until'] === $paid + 5 * 86400 && !family_site_gift($db,3,['active'=>false])['active'],
    'Paid months have priority over promo days');
$error('code', fn() => $redeem(5,$code));
$error('used', fn() => $redeem(3,$code));
promo_check(!$find(1)['active'] && $find(1)['used'] === 2, 'Limit applies to every family');
$private = $admin(['targetId'=>2,'limit'=>1,'days'=>20]+$create);
$error('code', fn() => $family(5,['action'=>'redeem','code'=>$private['code'],'targetId'=>2,'user_id'=>2]));
promo_check($find(2)['used'] === 0 && $find(2)['targetId'] === 2, 'Personal codes remain private');
$extension = $redeem(2, $private['code']);
promo_check($extension['until'] === $first['until'] + 20 * 86400, 'Gift extension');
$history = studio_passes_dispatch($db,1,['action'=>'passes.history','id'=>2],$cfg)['history'];
promo_check(array_column($history,'action') === ['promo','promo'] && array_column($history,'admin') === [1,1],
    'Journal credits the issuer, not the recipient');
$error('conflict', fn() => studio_passes_dispatch($db,1,
    ['action'=>'passes.grant','id'=>2,'revision'=>0,'days'=>1],$cfg));
$other = $admin($create);
$manual = studio_passes_dispatch($db,1,['action'=>'passes.grant','id'=>5,'revision'=>0,'days'=>1],$cfg);
$bonus = $redeem(5,$other['code']);
promo_check($bonus['until'] === $manual['items'][0]['giftUntil']+5*86400, 'Promo follows manual gift');
$stopped = $admin(['id'=>$other['changedId']]+$disable);
promo_check($stopped['changedId'] === 3 && !$find(3)['active'] && family_site_gift($db,5,['active'=>false])['giftActive'],
    'Stopping a campaign never revokes previous gifts');
$error('conflict', fn() => $admin(['id'=>3]+$disable));
$error('code', fn() => $redeem(7,$other['code']));
$expired = $admin($create);
$db->exec('UPDATE bukwosha_studio_promos SET expires_at=1 WHERE id=4');
$error('code', fn() => $redeem(7,$expired['code']));
promo_check(!$find(4)['active'], 'Expired');
$retry = $admin($create);
for ($i=0; $i<8; ++$i) $error('code', fn() => $redeem(6,$i % 2 ? [] : 'bogus'));
$error('rate', fn() => $redeem(6,$retry['code']));
$db->exec('UPDATE bukwosha_studio_promo_attempts SET expires_at=0 WHERE user_id=6');
$redeem(6,$retry['code']);
promo_check($find(5)['used'] === 1, 'Retry possible after ten minutes');

// Fail after both the campaign increment and gift insert. Neither may survive.
$db->exec("CREATE TRIGGER unavailable_receipts BEFORE INSERT ON bukwosha_studio_redemptions
    BEGIN SELECT RAISE(ABORT, 'test failure'); END");
try {
    $redeem(8,$retry['code']);
    throw new RuntimeException('Expected SQLite trigger');
} catch (PDOException $e) {
    promo_check(!$db->inTransaction() && $find(5)['used'] === 1
        && !family_site_gift($db,8,['active'=>false])['active'], 'Rollback after failed receipt');
}
$db->exec('DROP TRIGGER unavailable_receipts');
$redeem(8,$retry['code']);
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=2');
promo_check($find(2) === null && $find(1)['used'] === 2
    && !$db->query('SELECT COUNT(*) FROM bukwosha_studio_redemptions WHERE user_id=2')->fetchColumn()
    && !$db->query('SELECT COUNT(*) FROM bukwosha_studio_promo_attempts WHERE user_id=2')->fetchColumn(),
    'Deletion cascades personal data but never reopens public quotas');
$final = $admin($create,10);
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=10');
promo_check($redeem(11,$final['code'])['days'] === 5, 'An old issuer id cannot block a valid gift');
promo_check($billing() === $before, 'No payments, devices or paid codes were modified');
echo "Studio promo setup, private codes, quotas, rate limits and transactional gifts OK\n";
