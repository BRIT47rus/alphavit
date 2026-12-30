<?php
declare(strict_types=1);
// This test needs only PDO SQLite. No deployed credentials or network calls.
require __DIR__ . '/../backend/auth/studio-lib.php';

function studio_check(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

function studio_fails(string $error, callable $fn): void
{
    try {
        $fn();
    } catch (StudioError $e) {
        studio_check($e->getMessage() === $error, "Expected $error, got " . $e->getMessage());
        return;
    }
    throw new RuntimeException("Expected $error");
}

$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec('PRAGMA foreign_keys=ON');
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY, created_at TIMESTAMP NOT NULL)');
$db->exec("INSERT INTO bukwosha_auth_users VALUES (1,CURRENT_TIMESTAMP),(2,'2020-01-01 12:00:00')");
// Exercise the real migration, adapting only the MySQL DDL dialect.
$ddl = str_replace(["\r", 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY'],
    ['', 'INTEGER PRIMARY KEY AUTOINCREMENT'], file_get_contents(__DIR__ . '/../backend/auth/studio.sql'));
$ddl = preg_replace(['~ ENGINE=InnoDB[^;]+;~', '~^ +INDEX .*,$~m'], [';', ''], $ddl);
$db->exec($ddl);
$db->exec($ddl);
$cfg = ['site_admin_ids' => [1, 777], 'council_moderator_ids' => [2], 'presence_enabled' => true];
$send = static fn(array $req) => studio_dispatch($db, 1, $req, $cfg);
$list = ['action' => 'list'];
$overview = ['action' => 'overview'];
foreach ([[], ['site_admin_ids' => ['1',-7,0,1.0,true]], ['council_moderator_ids' => [1]]] as $denied) {
    studio_fails('forbidden', fn() => studio_dispatch($db, 1, $list, $denied));
}
studio_fails('forbidden', fn() => studio_dispatch($db, 2, ['action'=>'publish','user'=>1], $cfg));
studio_fails('forbidden', fn() => studio_dispatch($db, 777, $overview, $cfg));
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['CONTENT_TYPE'] = 'application/json; charset=utf-8';
foreach (['','https://game.bukwosha.ru','https://example.com'] as $origin) {
    $_SERVER['HTTP_ORIGIN'] = $origin;
    studio_fails('forbidden', 'studio_require_post');
}
$_SERVER['HTTP_ORIGIN'] = 'https://bukwosha.ru';
studio_require_post();
$_SERVER['CONTENT_TYPE'] = 'text/plain';
studio_fails('invalid', 'studio_require_post');
$_SERVER['REQUEST_METHOD'] = 'GET';
studio_fails('invalid', 'studio_require_post');

$card = ['slot'=>'home','title'=>'Неделя чтения','body'=>"Начните с одной страницы.\nОбсудите её вместе.",
    'href'=>'/plan-na-nedelyu/#family-plan','cta'=>'К плану'];
$draft = static fn(array $data, int $id=0, int $revision=0) =>
    $send(['action'=>'save','id'=>$id,'revision'=>$revision,'draft'=>$data]);
$change = static fn(string $action, int $id, int $revision) => $send(compact('action','id','revision'));
foreach ([
    ['slot'=>'account'], ['slot'=>true], ['body'=>'Начните <b>сегодня</b>'], ['body'=>str_repeat('Я',1501)],
    ['title'=>str_repeat('я',111)], ['title'=>"А\nБ"], ['title'=>[]], ['title'=>'ой'], ['body'=>'  ...  '],
    ['cta'=>''], ['href'=>''], ['cta'=>'Я'], ['cta'=>str_repeat('!',56)],
] as $bad) studio_fails('invalid', fn() => $draft($bad+$card));
foreach (['//example.com/', 'https://example.com/', '/../', '/игра/', '/foo/?q=x', '/foo/#x?', '/foo/%20/',
    '/auth/yandex/', '/payment/', '/api/', '/upravlenie/', '/'.str_repeat('a',159).'/'] as $href) {
    studio_fails('invalid', fn() => $draft(['href'=>$href]+$card));
}
studio_fails('invalid', fn() => studio_public($db, 'reading'));
studio_fails('invalid', fn() => $change('delete',0,0));
studio_check(!$send($list)['items'], 'Bad drafts must not be saved');
$created = $draft($card);
$id = $created['changedId'];
studio_check($created['items'][0]['revision'] === 1 && !studio_public($db,'home'), 'New drafts are private');
$change('publish',$id,1);
studio_check(studio_public($db,'home') === [$card], 'Public fields without metadata');
studio_fails('conflict', fn() => $draft($card,$id,1));
studio_fails('conflict', fn() => $change('delete',$id,2));
$edit = ['slot'=>'parents','title'=>'Новая версия']+$card;
$state = $draft($edit,$id,2)['items'][0];
studio_check($state['draft'] === $edit && $state['live'] === $card, 'Draft and live data stay separate');
studio_check(studio_public($db,'home') === [$card] && !studio_public($db,'parents'), 'Editing is private');
studio_fails('conflict', fn() => $change('publish',$id,2));
studio_fails('slot', fn() => $draft(['slot'=>'letters']+$card,$id,3));
$change('publish',$id,3);
studio_check(!studio_public($db,'home') && studio_public($db,'parents') === [$edit], 'Atomic move between sections');
$change('unpublish',$id,4);
studio_check(!studio_public($db,'parents') && $send($list)['items'][0]['draft'] === $edit, 'Withdrawal preserves draft');
studio_fails('conflict', fn() => $change('delete',$id,4));
studio_check(!$change('delete',$id,5)['items'], 'Unpublished draft deleted');
foreach (STUDIO_TOPICS as $topic) {
    $override = ['slot'=>$topic,'title'=>'Заголовок','body'=>str_repeat('Я',1500)];
    $id = $draft($override)['changedId'];
    studio_fails('slot', fn() => $draft($override));
    studio_fails('slot', fn() => $draft($card,$id,1));
    $change('publish',$id,1);
}
foreach (range(1,7) as $n) {
    $id = $draft(['slot'=>'council','title'=>"Совет $n"]+$card)['changedId'];
    if ($n <= 6) $change('publish',$id,1);
}
studio_fails('limit', fn() => $change('publish',$id,1));
studio_check(count(studio_public($db,'council')) === 9, 'Six cards and three independent council overrides');
$change('publish',$id-1,2);
$change('unpublish',$id-1,3);
$change('publish',$id,1);
studio_check(count(studio_public($db,'council')) === 9, 'Re-publication and position reuse');

$ping = ['visitor'=>str_repeat('a',32),'area'=>'games','activity'=>'play'];
foreach ([[], ['presence_enabled'=>true], ['site_admin_ids'=>[1]], ['presence_enabled'=>1]+$cfg] as $disabled) {
    studio_presence($db,null,$ping,$disabled);
}
$stats = $send($overview);
studio_check(!$stats['total'] && $stats['tracking'] && !$stats['moderator'] && $stats['pending'] === null, 'Tracking off by default');
studio_check($stats['accounts'] === 2 && $stats['registeredToday'] === 1, 'Registration count');
foreach ([['visitor'=>'me'],['area'=>'/skazki/'],['activity'=>'custom'],['user_id'=>1],['name'=>'abc']] as $invalid) {
    studio_fails('invalid', fn() => studio_presence($db,null,$invalid+$ping,$cfg));
}
$db->exec("CREATE TABLE bukwosha_council_posts(status TEXT);
    INSERT INTO bukwosha_council_posts VALUES ('pending'),('approved')");
studio_presence($db,null,$ping,$cfg);
studio_presence($db,null,$ping,$cfg);
$stats = $send($overview);
studio_check($stats['guests'] === 1 && $stats['pending'] === 1, 'Anonymous deduplication and pending counter');
studio_check(!str_contains(json_encode($stats), $ping['visitor']), 'No visitor token in overview');
studio_presence($db,2,$ping,$cfg);
$db->exec('UPDATE bukwosha_studio_presence SET seen_at=seen_at-10');
studio_presence($db,2,['visitor'=>str_repeat('b',32),'activity'=>'read','area'=>'tales'],$cfg);
$stats = $send($overview);
studio_check($stats['total'] === 1 && $stats['members'] === 1 && $stats['guests'] === 0
    && $stats['online'][0]['label'] === 'Семья №2' && $stats['online'][0]['activity'] === 'read', 'Latest member activity across devices');
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=2');
studio_check($send($overview)['total'] === 0, 'Removing account clears presence');
foreach (range(1,102) as $n) studio_presence($db,null,['visitor'=>sprintf('%032x',$n)]+$ping,$cfg);
$stats = $send($overview);
studio_check($stats['total'] === 102 && count($stats['online']) === 100, 'Counters are independent of the display limit');
studio_check(!studio_dispatch($db,1,$overview,['presence_enabled'=>false]+$cfg)['online'], 'Disabled view');
$db->exec('UPDATE bukwosha_studio_presence SET seen_at=seen_at-91');
studio_check($send($overview)['total'] === 0, 'Only last 90 seconds are visible');
$db->exec('UPDATE bukwosha_studio_presence SET seen_at=seen_at-810');
studio_presence($db,null,$ping,$cfg);
studio_check((int) $db->query('SELECT COUNT(*) FROM bukwosha_studio_presence')->fetchColumn() === 1, 'Expired rows cleaned');
echo "Studio tests passed. PDO SQLite in memory only.\n";
