<?php
declare(strict_types=1);
// php showcase/scripts/test-family.php. No credentials, real payments or production data.
require __DIR__ . '/../backend/auth/site-lib.php';
require __DIR__ . '/../backend/payment/lib.php';
require __DIR__ . '/../backend/payment/devices.php';
require __DIR__ . '/../backend/auth/plus-lib.php';
require __DIR__ . '/../backend/auth/registration.php';

function check_case(bool $ok, string $test): void
{
    if (!$ok) throw new RuntimeException($test);
}

final class FixtureDB extends PDO
{
    // SQLite serializes the whole write in these single-process tests.
    public function prepare(string $query, array $options = []): PDOStatement|false
    {
        return parent::prepare(str_replace(' FOR UPDATE', '', $query), $options);
    }
}
$db = new FixtureDB('sqlite::memory:');
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$db->sqliteCreateFunction('NOW', static fn() => 1000);
$db->sqliteCreateFunction('UNIX_TIMESTAMP', static fn($n) => $n);
$db->exec('CREATE TABLE bukwosha_site_progress(user_id INTEGER PRIMARY KEY, revision INTEGER, data_json TEXT);
CREATE TABLE bukwosha_account_payments(payment_id TEXT PRIMARY KEY, user_id INTEGER);
CREATE TABLE paid_users(access_code TEXT, yookassa_payment_id TEXT, status TEXT, expires_at INTEGER);
CREATE TABLE device_activations(access_code TEXT, device_id TEXT, UNIQUE(access_code, device_id));');

$snapshot = [
    'shelf_1' => '["/skazki/po-slogam/repka/","/priklyucheniya/#rostok"]',
    'resume_1' => '{"path":"/skazki/po-slogam/repka/","index":8}',
    'petFav_2' => '["study","laberint/"]',
    'bukwosha_goal' => '5',
    'bukwosha_treker' => '{"А":null,"Ё":"2026-12-30"}',
    'bukwosha_daily_1' => '{"days":{"2026-12-29":"letter"},"streak3":true}',
    'bukwosha_tropa_2' => '{"v":1,"started":true,"steps":{"play":true,"read":true},"items":["bowl","book"],"pending":null}',
    'bukwosha_adventure_v1_3' => '{"stage":4,"done":[4,6],"magic":{"chudo-kot":{"first":"helped"}},"garden":{"results":["solo"],"flower":"mak"}}',
];
$json = site_encode($snapshot);
check_case($json !== null, 'valid profile records');
check_case(site_merge_legacy([], $snapshot) === array_slice($snapshot, 0, 4), 'old tabs keep newer profile keys');
$week = ['start'=>'2026-12-29','days'=>[2,3,1,0,0,0,0],'history'=>['2026-12-28']];
$weekSave = ['bukwosha_weekplan_3'=>json_encode($week)];
check_case(site_encode($weekSave) !== null, 'valid weekly plan');
check_case(site_merge_legacy([], $snapshot+$weekSave, 2) === $weekSave, 'v2 cannot wipe the weekly plan');
check_case(site_merge_legacy([], $snapshot+$weekSave, 3) === [], 'v3 can clear a plan');
$routes = ['bukwosha_route'=>'[0,0,0,0]', 'bukwosha_route_1'=>'[3,1,1,1]',
    'bukwosha_route_2'=>'[4,2,2,5]', 'bukwosha_route_3'=>'[8,2,2,7]'];
check_case(site_encode($routes) !== null, 'four separate route summaries');
foreach ([1, 2, 3] as $legacy) {
    check_case(site_merge_legacy([], $routes, $legacy) === $routes, 'old client keeps every route');
}
check_case(site_merge_legacy([], $routes, 4) === [], 'v4 recognises routes');
foreach (['[0,0,0,0,0]','[1,2,1,0]','[9,0,0,0]','[4,-1,1,0]','[1,0,1,4]','[8,3,1,7]',
    '[4,0,3,0]','[4,2,0,0]','[4,0,0,1]','[4,1,2,8]','[2,0,1,-1]','[2,0,true,0]','[1.0,0,0,0]',
    '{"0":0,"1":0,"2":0,"3":0}','{"age":"4-5"}','[1,1,"child",1]','["/page/",0,1,0]'] as $bad) {
    check_case(site_encode(['bukwosha_route_2'=>$bad]) === null, 'invalid route rejected');
}
check_case(site_encode(['bukwosha_route_4'=>'[1,1,1,1]'])===null, 'route slot outside family');
check_case(site_save($db, 2, 0, site_encode($routes)), 'save routes');
check_case((array) site_read($db, 2)['data'] === $routes, 'read exact route codes');
foreach ([
  ['start'=>'2026-02-29'],['start'=>'2026-13-01'],['history'=>['2026-12-30']],
  ['history'=>['2026-12-01','2026-12-01']],['history'=>['2026-12-02','2026-12-01']],
  ['child'=>'not allowed'],['days'=>[1,1,1]],['days'=>[0,0,0,0,0,0,'2']],['days'=>[0,0,0,0,0,0,4]],
] as $bad) check_case(site_encode(['bukwosha_weekplan'=>json_encode($bad+$week)])===null,'malformed weekly plan rejected');
foreach ([
    ['petFav','["../user"]'], ['resume','{"path":"//other.ru/","index":1}'],
    ['resume','{"path":"/skazki/name/","title":"secret","index":0}'],
    ['resume','{"path":"/skazki/name/","index":-1}'], ['shelf','["/skazki/../"]'],
    ['shelf_4','[]'], ['shelf','["/skazki/x/?mail=a"]'], ['bukwosha_goal_1','1'],
] as [$name,$raw]) check_case(site_encode([$name=>$raw]) === null, 'invalid item '.$name);

$sent = [];
$fakeMail = function (...$mail) use (&$sent) { $sent[] = $mail; return true; };
$first = str_repeat('a',32);
auth_registration_notice(['client_secret'=>'never-send'], $first, $first, $fakeMail);
auth_registration_notice([], str_repeat('b',32), $first, $fakeMail);
auth_registration_notice(['registration_mail_to'=>''], $first, $first, $fakeMail);
check_case(count($sent) === 1 && $sent[0][0] === 'bukwosha@mail.ru', 'notification recipient');
$body = base64_decode($sent[0][2], true);
check_case(str_contains($body, 'Яндекс ID') && !str_contains($body, 'never-send')
    && !str_contains($body, '@') && !str_contains($body, $first), 'anonymous first-login mail only');
foreach (['bukwosha_treker_4','bukwosha_treker_extra','bukvosha_subscription','@alphabet_progress','bukwosha_voice','bukwosha_lesson'] as $name) {
    check_case(site_encode([$name=>'{}']) === null, 'unexpected key ' . $name);
}
check_case(site_encode(['bukwosha_daily'=>'{"days":{},"email":"test@example.com"}']) === null, 'nested private data');
check_case(site_encode(['bukwosha_treker'=>'invalid']) === null, 'malformed record');
check_case(site_save($db, 1, 0, $json), 'first save');
check_case(!site_save($db, 1, 0, '{}'), 'concurrent first save');
check_case(site_read($db, 2)['revision'] === 1 && (array) site_read($db, 2)['data'] === $routes, 'isolated owners');
check_case((array) site_read($db, 1)['data'] === $snapshot, 'lossless read');
check_case(site_save($db, 1, 1, '{}') && !site_save($db, 1, 1, $json), 'stale version rejected');
check_case(site_read($db, 1)['revision'] === 2, 'revision advanced');

$db->exec("INSERT INTO paid_users VALUES ('test1', 'pay1', 'pending', 2000), ('test2', 'pay2', 'paid', 3000);
INSERT INTO bukwosha_account_payments VALUES ('pay1', 1)");
$device = str_repeat('a',32);
$load = fn(int $id) => family_plus($db, $id, 'load', $device, null);
check_case(!$load(1)['active'], 'pending checkout cannot grant access');
$db->exec("UPDATE paid_users SET status='paid' WHERE yookassa_payment_id='pay1'");
check_case($load(1) === ['active'=>true,'expiresAt'=>2000000,'device'=>'available'], 'verified checkout, no code returned');
check_case(!$load(2)['active'], 'paid account cannot leak to a guest or another user');
check_case(family_plus($db, 2, 'link', $device, 'test1')['error'] === 'linked', 'no account takeover by code');
check_case(family_plus($db, 2, 'link', $device, 'test2')['device'] === 'enabled', 'prior payment linked');
check_case(family_plus($db, 2, 'link', $device, 'test2')['device'] === 'enabled', 'same device idempotent');
foreach (['b','c','d'] as $letter) {
    $result = family_plus($db, 2, 'enable', str_repeat($letter,32), null);
    check_case($result['device'] === ($letter === 'd' ? 'limit' : 'enabled'), 'max three devices');
}
check_case($load(2)['device'] === 'enabled', 'old device still active');
$db->exec("UPDATE paid_users SET expires_at=999 WHERE yookassa_payment_id='pay2'");
check_case(!$load(2)['active'], 'expired access');
check_case(family_plus($db, 3, 'link', $device, 'test2')['error'] === 'code', 'expired code rejected');
echo "Family storage, revisions, checkout ownership, expiry, activation and three-device limit OK\n";
