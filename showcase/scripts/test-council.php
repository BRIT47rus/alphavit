<?php
declare(strict_types=1);
// Only PDO SQLite in memory. No real credentials, notifications or network.
require __DIR__ . '/../backend/auth/council-lib.php';

function check_council(bool $result, string $test): void
{
    if (!$result) throw new RuntimeException($test);
}

function expect_council_error(string $code, callable $call): void
{
    try {
        $call();
    } catch (CouncilError $e) {
        check_council($e->getMessage() === $code, "$code expected, received " . $e->getMessage());
        return;
    }
    throw new RuntimeException("Expected $code");
}

$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec('PRAGMA foreign_keys=ON');
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY)');
$db->exec('INSERT INTO bukwosha_auth_users VALUES (101), (102), (103), (104), (105)');
// Run the actual migration twice. Replace only MySQL-specific index and table syntax.
$sql = file_get_contents(__DIR__ . '/../backend/auth/council.sql');
$sql = str_replace('BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY', 'INTEGER PRIMARY KEY AUTOINCREMENT', $sql);
$sql = preg_replace(['~ ENGINE=InnoDB[^;]+;~', '~^ +INDEX .*,$~m'], [';', ''], str_replace("\r", '', $sql));
$db->exec($sql);
$db->exec($sql);

$cfg = ['council_moderator_ids' => [103]];
$send = static fn(?int $who, array $request, ?array $config = null) =>
    council_dispatch($db, $who, $request, $config ?? $cfg);
$load = ['action' => 'load'];
$inbox = ['action' => 'inbox'];
$question = ['action' => 'question', 'topic' => 'reading', 'text' => 'Как сложить слог МА вместе с ребёнком?'];
$mark = static fn(string $id, string $action = 'save', bool $value = true) => compact('action','id','value');
$moderate = static fn(string $id, string $status = 'approved') => ['action' => 'moderate', 'id' => $id, 'status' => $status];
$answer = static fn(string $parent, string $text) => ['action' => 'answer', 'parent' => $parent, 'text' => $text];

check_council(!$send(null, $load, [])['posting'], 'posting disabled by default');
foreach ([[], ['council_moderator_ids'=>[999]], ['council_moderator_ids'=>['101']], ['council_moderator_ids'=>true]] as $closed) {
    expect_council_error('posting_closed', fn() => $send(101, $question, $closed));
    expect_council_error('posting_closed', fn() => $send(101, $answer('reading', 'Давайте споём звуки вместе.'), $closed));
    expect_council_error('forbidden', fn() => $send(101, $moderate('p1'), $closed));
}
foreach ([$inbox, $question, $mark('reading'), ['action'=>'read'], $moderate('p1')] as $request) {
    expect_council_error('unauthorized', fn() => $send(null, $request));
}
expect_council_error('unauthorized', fn() => $send(999, $question));
foreach (['reading','letters','attention'] as $key) {
    $send(104, $mark($key), []);
    $send(104, $mark($key, 'help'), []);
    $send(104, $mark($key, 'help'), []);
}
$guest = $send(null, $load);
check_council($guest['counts']->reading === 1 && !$guest['saved'] && !$guest['helped'], 'anonymous counts, no marks');
check_council($send(104, $inbox)['savedCount'] === 3 && $send(101, $inbox)['savedCount'] === 0, 'private saved items');
$send(104, $mark('letters','save',false));
$send(104, $mark('letters','help',false));
check_council(!isset($send(null,$load)['counts']->letters) && $send(104,$inbox)['savedCount'] === 2, 'remove marks');
expect_council_error('missing', fn() => $send(104, $mark('unknown')));
expect_council_error('value', fn() => $send(104, ['action'=>'save','id'=>'reading','value'=>'false']));

foreach (['Напишите на name@example.ru', 'Позвоните +7 (902) 555-00-11', 'Подробности forum.ru', 'Ссылка <b>здесь</b>',
    'Смотрите пример.рф', 'Давайте перейдём в телеграм', 'Заходите на test . ru', 'Пример https://example.com/'] as $text) {
    expect_council_error('contact', fn() => $send(101, ['text'=>$text] + $question));
}
foreach ([[], "\u{200B}Пример текста", " \t ", 'коротко', str_repeat('Я', 501)] as $text) {
    expect_council_error('text', fn() => $send(101, ['text'=>$text] + $question));
}
expect_council_error('topic', fn() => $send(101,['topic'=>'other'] + $question));
check_council(council_text(str_repeat('А', 500)) === str_repeat('А',500), 'Unicode length');

$posted = $send(101, $question + ['status'=>'approved','user_id'=>103,'moderator'=>true]);
$id = $posted['mine'][0]['id'];
check_council(!$posted['posts'] && !$posted['queue'] && !$posted['moderator'] && $posted['mine'][0]['status']==='pending', 'forced premoderation');
check_council(!$send(102, $load)['mine'] && !$send(null,$load)['posts'], 'pending item private');
check_council($send(103, $load)['queue'][0]['id'] === $id, 'moderator queue');
expect_council_error('duplicate', fn() => $send(101, ['text'=>'  как   сложить слог МА вместе с ребёнком?  '] + $question));
expect_council_error('rate', fn() => $send(101, ['text'=>'Попробовать другие буквы?'] + $question));
expect_council_error('missing', fn() => $send(102, $mark($id)));
expect_council_error('missing', fn() => $send(102, $answer($id, 'Этот вопрос пока не опубликован.')));
expect_council_error('forbidden', fn() => $send(101, $moderate($id)));
expect_council_error('status', fn() => $send(103, $moderate($id, 'custom')));
$send(103, $moderate($id));
expect_council_error('conflict', fn() => $send(103, $moderate($id, 'rejected')));
$public = $send(null, $load)['posts'][0];
check_council(!$public['own'] && $public['parent'] === null && $public['text'] === $question['text'], 'approved question publicly visible');
check_council(!array_diff(array_keys($public), ['id','parent','topic','text','own','status']), 'no private metadata');
check_council($send(101,$load)['posts'][0]['own'] === true, 'author flag');

$reply = $send(102, $answer($id, 'Предложите протянуть звук М и плавно добавить А.') + ['topic'=>'attention'])['mine'][0];
check_council($reply['parent'] === $id && $reply['topic'] === 'reading', 'parent controls topic');
check_council(!$send(101,$inbox)['unread'], 'no alerts before approval');
$send(103,$moderate($reply['id']));
check_council($send(101,$inbox)['unread'] === [$reply['id']] && !$send(102,$inbox)['unread'], 'only author notified');
expect_council_error('missing', fn() => $send(104, $answer($reply['id'], 'Нельзя отвечать на ответ.')));
$send(102, ['action'=>'read','id'=>$reply['id']]);
check_council($send(101,$load)['unread'] === [$reply['id']], 'read status is private');
$send(104,$mark($reply['id']));
$send(104,$mark($reply['id'],'help'));
$seed = $send(104, $answer('letters','Попробуйте выложить обе буквы из крупы.'))['mine'][0];
check_council($seed['parent'] === 'letters', 'built-in topic');
$send(103,$moderate($seed['id'], 'rejected'));
check_council($send(104,$load)['mine'][0]['status'] === 'rejected' && count($send(null,$load)['posts'])===2, 'rejected item private');

for ($i=0; $i<5; ++$i) {
    $send(105, ['text'=>"Поделитесь идеей для занятия $i"] + $question);
    $db->exec('UPDATE bukwosha_council_posts SET created_at=created_at-31 WHERE user_id=105');
}
expect_council_error('rate', fn() => $send(105, $question));
$db->exec("INSERT INTO bukwosha_council_posts (user_id,topic,body,status,created_at,approved_at)
    VALUES " . implode(',',array_fill(0,151,"(105,'reading','Другая запись','approved',1," . (time()+1) . ")")));
check_council(count($send(null,$load)['posts'])===150, 'public activity window');
foreach ([101,104] as $user) {
    $seen = array_column($send($user,$load)['posts'],'id');
    check_council(in_array($id,$seen,true) && in_array($reply['id'],$seen,true), 'readable notification or bookmark with parent');
}
$send(101, ['action'=>'read','id'=>$reply['id']]);
check_council(!$send(101,$inbox)['unread'], 'explicit read');
$db->exec('UPDATE bukwosha_council_posts SET created_at=created_at-50 WHERE user_id IN (101,102)');
$own = $send(101, $answer($id, 'Поделюсь своим вариантом на завтра.'))['mine'][0];
$send(103,$moderate($own['id']));
check_council(!$send(101,$inbox)['unread'], 'no self notification');
$again = $send(102, $answer($id, 'Можно начать со знакомой мелодии.'))['mine'][0];
$send(103,$moderate($again['id']));
check_council(count($send(101,$inbox)['unread']) === 1 && !$send(101, ['action'=>'read'])['unread'], 'mark all read');
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=101');
check_council($send(104,$inbox)['savedCount']===2, 'deleting a thread also removes dependent marks');
check_council((int) $db->query('SELECT COUNT(*) FROM bukwosha_council_posts WHERE question_id IS NOT NULL')->fetchColumn()===0, 'cascade replies');
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=103');
check_council(!$send(null,$load)['posting'], 'no moderator left');
check_council(!$db->inTransaction(), 'all error paths rolled back');
echo "Council tests passed. SQLite in memory, no production requests.\n";
