<?php
declare(strict_types=1);
require __DIR__ . '/../backend/auth/studio-tales.php';

function tales_check(bool $test, string $reason): void
{
    if (!$test) throw new RuntimeException($reason);
}

function tales_fails(string $expected, callable $fn): void
{
    try {
        $fn();
    } catch (StudioError $e) {
        tales_check($e->getMessage() === $expected, "Expected $expected, received " . $e->getMessage());
        return;
    }
    throw new RuntimeException("Expected $expected");
}

$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY)');
$db->exec('INSERT INTO bukwosha_auth_users VALUES (4),(5)');
$ddl = str_replace('BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY',
    'INTEGER PRIMARY KEY AUTOINCREMENT', file_get_contents(__DIR__ . '/../backend/auth/studio-tales.sql'));
$db->exec(preg_replace('~ ENGINE=InnoDB[^;]+;~', ';', $ddl));
$config = ['site_admin_ids' => [4, 9], 'council_moderator_ids' => [5]];
$admin = static fn(array $req, int $user = 4) => studio_tales_dispatch($db, $user, $req, $config);
$guest = static fn(array $req = []) => studio_tales_public($db, $req);
$change = static fn(string $action, int $id, int $revision) => [
    'action'=>'tales.' . $action, 'id'=>$id, 'revision'=>$revision,
];
$text = ['title'=>'Звезда', 'body'=>"За окошком котёнка загорелась звезда.\n\nКак же она сияла!"];
$save = $change('save', 0, 0) + ['path'=>'', 'draft'=>$text];
foreach ([5,9] as $invalid) {
    tales_fails('forbidden', fn() => $admin($save, $invalid));
    tales_fails('forbidden', fn() => $admin(['action'=>'tales.list'], $invalid));
}
foreach (['', '<b>Сказка</b> про котёнка', str_repeat('а', 70001), str_repeat("я\n", 4002)] as $bad) {
    tales_fails('invalid', fn() => $admin(['draft'=>['body'=>$bad] + $text] + $save));
}
foreach ([['id'=>'0'], ['id'=>['1']], ['path'=>'/skazki/../'], ['path'=>'/igry/'], ['draft'=>'1']] as $bad) {
    tales_fails('invalid', fn() => $guest($bad));
}
tales_check(studio_tales_public(null, []) === ['items'=>[]], 'Studio disabled');
tales_check(studio_tales_public(null, ['id'=>'1']) === ['item'=>null], 'Studio disabled by id');
$create = $admin($save);
$id = $create['changedId'];
$byId = ['id'=>(string) $id];
tales_check($create['items'][0]['draft'] === $text, 'Saved draft');
tales_check(!isset($admin(['action'=>'tales.list'])['items'][0]['draft']['body']), 'Small admin list');
tales_check($admin(['action'=>'tales.get','id'=>$id])['item']['draft'] === $text, 'Selected draft');
tales_check($guest()['items'] === [] && !$guest($byId)['item'], 'Draft must be private');
$publish = $admin($change('publish', $id, 1) + ['draft'=>['body'=>'Should be ignored']]);
tales_check($publish['items'][0]['live'] === $text, 'Publish saved content only');
tales_check($guest()['items'] === [['id'=>$id, 'path'=>'', 'title'=>$text['title']]], 'Public list fields');
tales_fails('conflict', fn() => $admin($change('delete', $id, 2)));
$new = ['title'=>'Поздняя звезда', 'body'=>'Совсем другой текст, которого нет на сайте.'];
$admin($change('save', $id, 2) + ['path'=>'', 'draft'=>$new]);
tales_check($guest($byId)['item'] === ['id'=>$id,'path'=>''] + $text, 'Editing a live story keeps the public version');
foreach (['publish','unpublish','delete'] as $action) {
    tales_fails('conflict', fn() => $admin($change($action, $id, 2)));
}
$admin($change('publish', $id, 3));
tales_check($guest($byId)['item']['body'] === $new['body'], 'Second publication');
$admin($change('unpublish', $id, 4));
tales_check(!$guest($byId)['item'] && !$guest()['items'], 'Unpublished');
$admin($change('delete', $id, 5));
tales_fails('conflict', fn() => $admin(['action'=>'tales.get','id'=>$id]));

$path = '/skazki/narodnye/gusi-lebedi/';
$original = ['title'=>'Гуси-лебеди', 'path'=>$path, 'body'=>'Исходный текст сказки.'];
$edit = ['path'=>$path,'draft'=>['title'=>$original['title']] + $text] + $save;
$static = static fn(array $req) => studio_tales_change($db, $req, [$original]);
tales_fails('source', fn() => $static(['draft'=>$text] + $edit));
tales_fails('source', fn() => $static(['path'=>'/skazki/narodnye/kolobok/'] + $edit));
$id = $static($edit);
tales_fails('source', fn() => $static($change('save', $id, 1) + $save));
tales_check(!$guest(['path'=>$path])['item'], 'No static changes until published');
$static($change('publish', $id, 1));
tales_check($guest(['path'=>$path])['item']['body'] === $text['body'], 'Static override');
tales_check(!$guest()['items'] && !$guest(['id'=>(string) $id])['item'], 'Not duplicated as a new story');
$admin($change('unpublish', $id, 2));
tales_check(!$guest(['path'=>$path])['item'], 'Revert to original');
tales_check($admin(['action'=>'tales.get','id'=>$id])['item']['draft']['body'] === $text['body'], 'Keep draft');
echo "Studio tales OK (in-memory SQLite)\n";
