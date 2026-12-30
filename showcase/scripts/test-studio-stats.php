<?php
declare(strict_types=1);
require_once __DIR__ . '/../backend/auth/studio-stats.php';

function stats_check(bool $ok, string $message): void
{
    if (!$ok) throw new RuntimeException($message);
}
function stats_fails(string $error, callable $fn): void
{
    try {
        $fn();
    } catch (StudioError $e) {
        stats_check($e->getMessage() === $error, 'Unexpected error ' . $e->getMessage());
        return;
    }
    throw new RuntimeException('Expected ' . $error);
}
function stats_migration(PDO $db, string $name): void
{
    $sql = str_replace(["\r", 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY'],
        ['', 'INTEGER PRIMARY KEY AUTOINCREMENT'], file_get_contents(__DIR__ . '/../backend/auth/' . $name . '.sql'));
    $sql = preg_replace(['~ ENGINE=InnoDB[^;]+;~', '~^ +INDEX .*,$~m'], [';', ''], $sql);
    $db->exec($sql);
}

$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec('PRAGMA foreign_keys=ON');
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY, created_at TIMESTAMP NOT NULL, account_key TEXT)');
$db->exec("INSERT INTO bukwosha_auth_users VALUES (1,CURRENT_TIMESTAMP,'".str_repeat('c',32)."'),(2,CURRENT_TIMESTAMP,'".str_repeat('d',32)."')");
stats_migration($db, 'studio');
$config = ['site_admin_ids'=>[1,99], 'presence_enabled'=>true];
$off = array_replace($config, ['presence_enabled'=>false]);
$query = ['action'=>'stats.daily','days'=>7];
$read = static fn(array $overrides = []) => studio_stats_dispatch($db,1,array_replace($query,$overrides),$config);
$visitor = str_repeat('a',32);
$packet = ['area'=>'games','activity'=>'view','visitor'=>$visitor];
$open = ['area'=>'games','activity'=>'play','visitor'=>$visitor,'game'=>'bubbles'];
$signal = static fn(array $event, ?int $user=null) => studio_stats_signal($db,$user,$event,$config);
// Upgrading just PHP should never knock out live presence.
$signal($packet);
$signal($open);
stats_check(studio_overview($db,1,$config)['total']===1,'presence without stats migration');
stats_fails('stats_setup', fn()=>$read());
stats_fails('forbidden', fn()=>studio_stats_dispatch($db,2,$query,$config));
stats_fails('forbidden', fn()=>studio_stats_dispatch($db,99,$query,$config));
stats_check(studio_stats_dispatch($db,1,$query,$off)===['tracking'=>false],'disabled before migration');
stats_migration($db,'studio-stats');
stats_migration($db,'studio-stats');
foreach ([0,1,6,'7',14,7.0,31,[],true,null] as $period) {
    stats_fails('invalid', fn()=>$read(['days'=>$period]));
}
stats_fails('invalid', fn()=>$read(['action'=>'stats.other']));
stats_fails('invalid', fn()=>$read(['visitor'=>$visitor]));
foreach ([null,true,'','https://game.bukwosha.ru/bubbles','bubbles?name=private','opens','members','guests',[]] as $game) {
    stats_fails('invalid', fn()=>$signal(array_replace($open,['game'=>$game])));
}
foreach ([['name'=>'private'], ['user'=>2], ['visitor'=>'bad'], ['area'=>'private'], ['activity'=>'view']] as $extra) {
    stats_fails('invalid', fn()=>$signal(array_replace($open,$extra)));
}
studio_stats_signal($db,1,$open,$off);
stats_check(!array_sum(array_column($read()['days'],'opens')),'disabled or rejected game not counted');
stats_check(!array_sum(array_column($read()['days'],'members')),'disabled visit not counted');
$signal($packet);
$signal($packet);
$signal($open,2);
$signal($open,2);
$signal(array_replace($open,['game'=>'memory']),2);
$signal(array_replace($open,['visitor'=>str_repeat('b',32)]),1);
$results = $read();
stats_check(studio_dispatch($db,1,$query,$config)===$results,'admin dispatcher integration');
stats_check(count($results['days'])===7 && count($read(['days'=>30])['days'])===30,'full periods');
stats_check($results['days'][6]===['date'=>studio_stats_date(time())->format('Y-m-d'),
    'guests'=>1,'members'=>1,'opens'=>3],'tab/heartbeat/login/repeat dedup');
stats_check($results['games']===[
    ['id'=>'bubbles','title'=>'Шарики','opens'=>2], ['id'=>'memory','title'=>'Мемори','opens'=>1],
],'ranked real links');
stats_check(!str_contains(json_encode($results),$visitor),'no browser key in response');
foreach ($db->query('SELECT * FROM bukwosha_studio_dedup') as $token) {
    stats_check(array_keys($token)===['token','expires_at'] && strlen($token['token'])===64
        && $token['token']!==hash('sha256',$visitor),'no account or public online key in scratch table');
}
foreach (['visit','miss:all:private','partial:private:dino','lesson:done:letters:private','lesson:done',
    'lesson:left:private','game','search:found:other',null,true,[]] as $code) {
    stats_fails('invalid', fn()=>studio_learning_record($db,['counter'=>$code],time()));
}
stats_fails('invalid',fn()=>studio_learning_record($db,['counter'=>'search:found','user'=>1],time()));
foreach (['lesson:done:letters','lesson:left:join','lesson:left:join','partial:paint:dino',
    'miss:paint:dino','miss:all:other','search:found','search:found'] as $code) {
    studio_learning_record($db,['counter'=>$code],time());
}
studio_learning_record($db,['counter'=>'lesson:done:letters'],time()-8*86400);
$report=$read();
stats_check($report['days']===$results['days'] && $report['games']===$results['games'],'independent counters');
stats_check($report['steps'][0]===['title'=>'Дорожка к слогу МА','done'=>0,'left'=>2],'most exits first');
stats_check($report['steps'][1]['done']===1 && $read(['days'=>30])['steps'][1]['done']===2,'range');
stats_check($report['search']===['found'=>2,'miss'=>2,'partial'=>1,'topics'=>[
    ['title'=>'Раскраски · Динозавры','miss'=>1,'partial'=>1],['title'=>'Другие запросы','miss'=>1,'partial'=>0],
]],'only allowlisted search topics in report');
// Force the same device across midnight and idle boundaries without using the host timezone.
$at = strtotime('2026-09-30 20:59:59 UTC');
$db->exec('DELETE FROM bukwosha_studio_dedup');
$db->exec('DELETE FROM bukwosha_studio_daily');
$event = static fn(int $dt, ?string $game=null) => studio_stats_record($db,$at+$dt,$visitor,true,$game);
$event(0,'study');
$event(1,'study');
$event(59,'study');
$event(60,'study');
$event(110);
$event(950);
$event(1850);
$totals = $db->query("SELECT counted_on,total FROM bukwosha_studio_daily WHERE counter='members' ORDER BY counted_on")
    ->fetchAll(PDO::FETCH_KEY_PAIR);
stats_check($totals===['2026-09-30'=>1,'2026-10-01'=>2],'Moscow midnight and sliding visitor expiry');
stats_check((int)$db->query("SELECT SUM(total) FROM bukwosha_studio_daily WHERE counter='study'")->fetchColumn()===2,
    'one minute per game, even across midnight');
studio_stats_cleanup($db,$at+1+29*86400);
stats_check((int)$db->query('SELECT COUNT(*) FROM bukwosha_studio_dedup')->fetchColumn()===0,'delete temporary tokens');
stats_check($db->query('SELECT DISTINCT counted_on FROM bukwosha_studio_daily')->fetchAll(PDO::FETCH_COLUMN)
    ===['2026-10-01'],'keep only last 30 Moscow dates including today');
echo "Studio daily statistics OK\n";
