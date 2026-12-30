<?php
declare(strict_types=1);
// php showcase/scripts/test-family-profile.php. SQLite in memory only.
require_once __DIR__ . '/../backend/auth/family-lib.php';

function check_family(bool $ok, string $label): void
{
    if (!$ok) throw new RuntimeException($label);
}

$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec('PRAGMA foreign_keys=ON;
    CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY);
    INSERT INTO bukwosha_auth_users VALUES (1),(2),(3)');
// Use the shipped schema, replacing only MySQL table options and identity syntax.
$sql = file_get_contents(__DIR__ . '/../backend/auth/family-profile.sql');
$sql = str_replace('BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY', 'INTEGER PRIMARY KEY AUTOINCREMENT', $sql);
$db->exec(preg_replace('/ ENGINE=InnoDB[^;]+;/', ';', $sql));
$config = ['site_admin_ids'=>[1,99], 'council_moderator_ids'=>[2]];
$family = static fn(int $user, string $action, array $input=[]) =>
    family_settings($db, $user, ['action'=>$action]+$input);
$studio = static fn(string $action, array $input=[], int $user=1) =>
    studio_dispatch($db, $user, ['action'=>'notices.'.$action]+$input, $config)['items'];
$reject = static function (string $kind, int $status, callable $call) use ($db): void {
    try {
        $call();
        throw new RuntimeException("Expected $kind");
    } catch (StudioError $e) {
        check_family($e->getMessage() === $kind && $e->getCode() === $status, "Expected $kind ($status)");
        check_family(!$db->inTransaction(), 'failed request closes transaction');
    }
};

$profile = ['nickname'=>'Лисёнок 7', 'avatar'=>'book-glasses-8', 'revision'=>0];
$draft = ['title'=>'Новый урок', 'body'=>'Поиграйте со слогами.', 'href'=>'/roditelyam/#plan', 'cta'=>'К занятию'];
foreach (['load','summary','profile','read'] as $action) {
    $reject('unauthorized',401,fn() => $family(99,$action,$profile+['id'=>1]));
}
foreach (['list','send','archive'] as $action) {
    foreach ([2,3,99] as $user) {
        $reject('forbidden',403,fn() => $studio($action,['draft'=>$draft,'id'=>1],$user));
    }
}
$reject('invalid',400,fn() => $family(2,'notices.send',['draft'=>$draft]));
$reject('invalid',400,fn() => $studio('unknown'));
check_family($studio('list') === [], 'unauthorized calls leave notices empty');

$initial = ['nickname'=>'','avatar'=>FAMILY_AVATARS[0],'revision'=>0];
check_family($family(2,'load') === ['profile'=>$initial,'notices'=>[]], 'new account');
check_family($family(2,'summary') === ['avatar'=>'','unread'=>0], 'no avatar override before first save');
foreach ([
    ['nickname'=>str_repeat('Я',25)], ['nickname'=>null], ['nickname'=>[]], ['nickname'=>"\xC0\xAF"],
    ['nickname'=>'<b>Аня</b>'], ['nickname'=>"Маша\nИванова"], ['nickname'=>'🐱'],
    ['nickname'=>'@чужой'], ['nickname'=>'-Саша'], ['nickname'=>"Маша\u{202E}1"],
    ['avatar'=>'../star-d1'], ['avatar'=>'https://example.org/1'], ['avatar'=>[]],
    ['revision'=>-1], ['revision'=>'0'], ['revision'=>true],
] as $bad) $reject('invalid',400,fn() => $family(2,'profile',$bad+$profile));
check_family($family(2,'load')['profile'] === $initial, 'invalid data never saved');
$first = $family(2,'profile',['nickname'=>'  Лисёнок 7  ','user_id'=>3]+$profile);
$expected = array_replace($profile, ['revision'=>1]);
check_family($first === ['profile'=>$expected] && $family(2,'load')['profile'] === $expected, 'trim and reload');
check_family($family(3,'load')['profile'] === $initial, 'session determines the profile owner');
$reject('conflict',409,fn() => $family(2,'profile',$profile));
$reject('conflict',409,fn() => $family(3,'profile',$expected));
$other = ['nickname'=>str_repeat('Я',24),'avatar'=>'wink-c2','revision'=>0];
$family(3,'profile',$other);
$updated = ['nickname'=>"Семья О’Нил-7", 'avatar'=>'sleep-q1', 'revision'=>1];
$family(2,'profile',$updated);
$reject('conflict',409,fn() => $family(2,'profile',$expected));
check_family($family(2,'load')['profile'] === array_replace($updated, ['revision'=>2]), 'stale version cannot replace name or avatar');
check_family($family(3,'load')['profile'] === array_replace($other, ['revision'=>1]), 'independent second account, 24 letters');
$empty = $family(3,'profile',['nickname'=>'  ', 'revision'=>1]+$other)['profile'];
check_family($empty['nickname'] === '' && $empty['avatar'] === $other['avatar'], 'optional nickname can be cleared');

foreach ([null, 'text', [], ['title'=>'Я']+$draft, ['body'=>'<script>']+$draft,
    ['href'=>'//example.org/']+$draft, ['href'=>'/auth/']+$draft, ['cta'=>'']+$draft,
    ['body'=>str_repeat('а',1501)]+$draft] as $bad) {
    $reject('invalid',400,fn() => $studio('send',['draft'=>$bad]));
}
$sent = $studio('send',['draft'=>$draft]);
$id = $sent[0]['id'];
$notice = ['id'=>$id,'publishedAt'=>$sent[0]['publishedAt']]+$draft;
check_family($id > 0 && $notice['publishedAt'] > 0 && $sent === [$notice+['active'=>true,'reads'=>0]],
    'admin sees the message and aggregate count only');
$reject('duplicate',409,fn() => $studio('send',['draft'=>['title'=>' Новый урок ']+$draft]));
check_family($family(2,'summary') === ['avatar'=>'sleep-q1','unread'=>1], 'summary omits name, version and notice text');
check_family($family(3,'load')['notices'] === [$notice+['read'=>false]], 'public message fields only');
foreach ([-1,0,(string)$id,null,1.5] as $bad) {
    $reject('invalid',400,fn() => $family(2,'read',['id'=>$bad]));
    $reject('invalid',400,fn() => $studio('archive',['id'=>$bad]));
}
$reject('gone',409,fn() => $family(2,'read',['id'=>999]));
$read = $family(2,'read',['id'=>$id]);
check_family($read['notices'] === [$notice+['read'=>true]] && $family(2,'read',['id'=>$id]) === $read,
    'read mark is idempotent');
check_family($family(2,'summary') === ['avatar'=>'sleep-q1','unread'=>0]
    && $family(3,'summary') === ['avatar'=>'wink-c2','unread'=>1], 'independent unread badges');
check_family($studio('list') === [$notice+['active'=>true,'reads'=>1]], 'no duplicate reads or reader identities');
$family(3,'read',['id'=>$id]);
$archived = $studio('archive',['id'=>$id]);
check_family($archived === [$notice+['active'=>false,'reads'=>2]], 'archive retains aggregate');
check_family(!$db->query('SELECT COUNT(*) FROM bukwosha_family_reads')->fetchColumn(), 'archive erases individual marks');
check_family(!$family(2,'load')['notices'] && !$family(3,'load')['notices'], 'archive hidden from families');
$reject('gone',409,fn() => $family(3,'read',['id'=>$id]));
$reject('conflict',409,fn() => $studio('archive',['id'=>$id]));

$again = $studio('send',['draft'=>$draft])[0];
check_family($again['id'] !== $id && !$again['reads'] && $family(3,'summary')['unread'] === 1,
    'a new publication starts with no readers');
for ($i=2; $i<=6; $i++) $studio('send',['draft'=>['title'=>"Урок $i", 'body'=>'Описание урока']]);
$seventh = ['draft'=>['title'=>'Седьмой урок']+$draft];
$reject('limit',409,fn() => $studio('send',$seventh));
$feed = $family(2,'load')['notices'];
check_family(count($feed) === 6 && $feed[0]['title'] === 'Урок 6' && $family(2,'summary')['unread'] === 6,
    'six live notices, latest first');
$studio('archive',['id'=>$feed[0]['id']]);
$studio('send',$seventh);
for ($i=0; $i<21; $i++) {
    $latest = $studio('list')[0];
    $studio('archive',['id'=>$latest['id']]);
    $studio('send',$seventh);
}
$items = $studio('list');
check_family(count($items) === 26 && array_column($items,'active') === array_merge(
    array_fill(0,6,true), array_fill(0,20,false)), 'live feed followed by at most 20 archived notices');

$letters = static fn(string $action, int $recipient, array $fields=[], int $actor=1) =>
    studio_dispatch($db, $actor, ['action'=>'notices.letters.'.$action,'targetId'=>$recipient]+$fields, $config);
check_family($letters('list',2) === ['ready'=>false,'items'=>[]], 'letter setup is optional');
$reject('forbidden',403,fn() => $letters('setup',2,[],2));
$reject('missing',404,fn() => $letters('setup',999));
$reject('invalid',400,fn() => $letters('send',0,['draft'=>$draft]));
$reject('invalid',400,fn() => $studio('send',['targetId'=>2,'draft'=>$draft]));
check_family($letters('setup',2)['ready'] && $letters('setup',2)['ready'], 'idempotent letter setup');
check_family(str_replace("\r",'',trim(file_get_contents(__DIR__.'/../backend/auth/studio-letters.sql'))) ===
    str_replace("\r",'',STUDIO_LETTERS_TABLE), 'manual and automatic SQL agree');
$before = $family(3,'load');
$private = $letters('send',2,['draft'=>$draft])['items'][0];
$privateId = $private['id'];
$reject('duplicate',409,fn() => $letters('send',2,['draft'=>$draft]));
check_family($family(3,'load') === $before && !$letters('list',3)['items'] &&
    $family(3,'summary')['unread'] === 6 && $family(2,'summary')['unread'] === 7,
    'letters and counts are isolated even at the public limit');
$reject('gone',409,fn() => $family(3,'readLetter',['id'=>$privateId,'targetId'=>2]));
$reject('conflict',409,fn() => $letters('recall',3,['id'=>$privateId]));
$reject('forbidden',403,fn() => $letters('send',2,['draft'=>$draft],3));
foreach ([1,2] as $repeat) {
    $read = $family(2,'readLetter',['id'=>$privateId]);
    check_family($family(2,'summary')['unread'] === 6 && end($read['notices']) === $private+['personal'=>true,'read'=>true],
        'personal read receipts are idempotent');
}
check_family($letters('list',2)['items'] === [$private], 'no personal read receipt to admins');
check_family(!$letters('recall',2,['id'=>$privateId])['items'], 'recall');
$reject('gone',409,fn() => $family(2,'readLetter',['id'=>$privateId]));
for ($i=0; $i<6; $i++) $letters('send',2,['draft'=>['title'=>"Письмо $i"]+$draft]);
$reject('limit',409,fn() => $letters('send',2,['draft'=>$draft]));
check_family($studio('list') === $items, 'letters never enter broadcast feed');
$live = $items[0]['id'];
foreach ([2,3] as $user) $family($user,'read',['id'=>$live]);
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=2');
check_family(!$db->query('SELECT COUNT(*) FROM bukwosha_family_letters')->fetchColumn(), 'letters erased with account');
$reject('unauthorized',401,fn() => $family(2,'load'));
check_family($db->query('SELECT user_id FROM bukwosha_family_profiles')->fetchAll(PDO::FETCH_COLUMN) === [3]
    && $db->query('SELECT user_id FROM bukwosha_family_reads')->fetchAll(PDO::FETCH_COLUMN) === [3]
    && $studio('list')[0]['reads'] === 1, 'account deletion cascades only its profile and marks');
$db->exec('DELETE FROM bukwosha_family_notices WHERE id='.$live);
check_family(!$db->query('SELECT COUNT(*) FROM bukwosha_family_reads')->fetchColumn(), 'notice deletion cascades marks');
echo "Family profiles, privacy, notices, read receipts, archives, limits and deletion OK\n";
