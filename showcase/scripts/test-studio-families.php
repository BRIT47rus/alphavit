<?php
declare(strict_types=1);
require __DIR__ . '/../backend/auth/studio-families.php';

function check_card(bool $ok, string $message): void
{
    if (!$ok) throw new RuntimeException($message);
}

$db = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec("CREATE TABLE bukwosha_auth_users (
    id INTEGER PRIMARY KEY, created_at TIMESTAMP, last_login_at TIMESTAMP,
    yandex_user_id TEXT DEFAULT 'private-id', account_key TEXT DEFAULT 'private-key'
);
CREATE TABLE bukwosha_site_progress (user_id INTEGER PRIMARY KEY, updated_at TIMESTAMP, data_json TEXT);
INSERT INTO bukwosha_auth_users (id,created_at,last_login_at) VALUES
    (1,'2026-02-01 00:00:00','2026-02-04 02:30:42'), (4,'2026-05-05 12:35:06','2026-06-30 03:03:01');
INSERT INTO bukwosha_site_progress VALUES (4,'2026-06-15 09:05:20','private-progress')");
$config = ['site_admin_ids'=>[1,2], 'council_moderator_ids'=>[4]];
$run = static fn(array $request, int $admin=1) => studio_families_dispatch($db,$admin,$request,$config);
$fail = static function(array $request, string $code, int $admin=1) use ($run): void {
    try {
        $run($request, $admin);
        throw new RuntimeException('Expected ' . $code);
    } catch (StudioError $e) {
        check_card($e->getMessage() === $code, 'Wrong error ' . $e->getMessage());
    }
};
$detail = ['action'=>'passes.detail','id'=>4];
$fail($detail, 'forbidden', 4);
$fail($detail, 'forbidden', 2);
$fail($detail, 'forbidden', 0);
foreach ([null,0,-3,'4',true,4.1,[],9007199254740992] as $id) {
    $fail(['action'=>'passes.detail','id'=>$id], 'invalid');
}
$fail(['action'=>'passes.detail','id'=>99], 'missing');
$fail(['action'=>'passes.list','id'=>4], 'invalid');
$fail($detail + ['fields'=>'account_key'], 'invalid');
$expected = [
    'id'=>4,
    'createdAt'=>strtotime('2026-05-05 12:35:06 UTC'),
    'lastLoginAt'=>strtotime('2026-06-30 03:03:01 UTC'),
    'savedAt'=>strtotime('2026-06-15 09:05:20 UTC'),
];
check_card($run($detail) === $expected, 'Return only the three correct dates and internal number');
check_card(studio_dispatch($db,1,$detail,$config) === $expected, 'Studio routes passes.detail to the family card');
check_card($run(['action'=>'passes.detail','id'=>1])['savedAt'] === null, 'No save yet');
echo "Family card dates, privacy and roles OK\n";
