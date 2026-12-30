<?php
declare(strict_types=1);
// No site configuration or network. Run php scripts/test-theatre.php.
require __DIR__.'/../backend/auth/theatre-lib.php';
function ensure(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}
function fails(int $code, callable $call): void
{
    try { $call(); }
    catch (StudioError $error) {
        ensure($error->getCode()===$code,'Unexpected status '.$error->getCode());
        return;
    }
    throw new RuntimeException('Expected error '.$code);
}
$db=new PDO('sqlite::memory:',null,null,[
    PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
]);
$db->exec('PRAGMA foreign_keys=ON');
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
$db->exec('INSERT INTO bukwosha_auth_users (id) VALUES (1),(2),(3)');
$cfg=['site_admin_ids'=>[1,9],'presence_enabled'=>true];
$studio=fn($action,$extra=[])=>studio_dispatch($db,1,['action'=>'theatre.'.$action]+$extra,$cfg);
$load=fn(int $id,int $profile=0)=>theatre_dispatch($db,$id,['action'=>'load','profile'=>$profile]);
$save=fn($album,$rev=0,$profile=0)=>theatre_dispatch($db,2,['action'=>'save','profile'=>$profile,'revision'=>$rev,'album'=>$album]);
$signal=fn($event)=>theatre_count($db,['action'=>'count','event'=>$event],$cfg);
$setup=['action'=>'theatre.setup','confirmed'=>true];
$manualSql=trim(file_get_contents(__DIR__.'/../backend/auth/theatre.sql'));
$setupSql=implode("\n\n",THEATRE_SQL);
ensure(str_replace("\r\n","\n",$manualSql)===str_replace("\r\n","\n",$setupSql),'Manual installation diverged');
ensure(theatre_public($db)===['enabled'=>false] && $studio('load')===['ready'=>false],'Unexpected setup');
$signal('play');
fails(503,fn()=>$load(1));
fails(403,fn()=>studio_dispatch($db,2,$setup,$cfg));
fails(403,fn()=>theatre_admin($db,9,$setup,$cfg));
fails(400,fn()=>$studio('setup'));
fails(400,fn()=>$studio('setup',['confirmed'=>false]));
ensure(!theatre_ready($db),'Tables must require administrator confirmation');
$data=$studio('setup',['confirmed'=>true]);
ensure(theatre_public($db)===['enabled'=>true,'config'=>theatre_current($data['config'],$data['today'])],'Initial config');
ensure($data['tracking'] && $data['revision']===0,'Initial stats');
$config=['scenes'=>['sea','night'],'actors'=>['fox','owl','bear'],'weekly'=>'night','gift'=>'bow'];
$publish=fn($values,$revision=0)=>$studio('publish',['config'=>$values,'revision'=>$revision]);
foreach ([['weekly'=>'forest'],['actors'=>['panda','bear']],['actors'=>['fox','fox']],['gift'=>'invalid'],
    ['extra'=>true],['scenes'=>['winter'],'weekly'=>'winter']] as $error) {
    fails(400,fn()=>$publish($error+$config));
}
ensure($publish($config)['revision']===1,'Publish default revision');
// Simulate a row written by the original four-field editor.
studio_query($db,'UPDATE bukwosha_theatre_settings SET config_json=? WHERE id=1',[json_encode($config,JSON_THROW_ON_ERROR)]);
ensure($studio('load')['config']===($config+THEATRE_DEFAULTS),'Legacy row missing defaults');
fails(409,fn()=>$publish($config));
ensure($publish($config,1)['revision']===2,'Second publish');
fails(409,fn()=>$publish($config,1));
ensure($studio('setup',['confirmed'=>true])['config']===($config+THEATRE_DEFAULTS),'Repeated setup reset choices');
ensure(theatre_public($db)===['enabled'=>true,'config'=>theatre_current($config+THEATRE_DEFAULTS,$data['today'])],'Unintended public data');
$event=['title'=>'newyear','start'=>'2026-12-31','end'=>'2027-01-03','weekly'=>'sea','task'=>'jump','bonus'=>'friend','gift'=>'hat'];
$fullConfig=['events'=>[$event],'features'=>['name'=>false,'drawing'=>true,'adapt'=>true],'bonus'=>'stage']+$config+THEATRE_DEFAULTS;
foreach ([['features'=>['name'=>1]+$fullConfig['features']],['bonus'=>'other'],['task'=>'unknown'],
    ['events'=>[$event,['start'=>'2027-01-03']+$event]],['events'=>[[]]],['events'=>array_fill(0,7,$event)]] as $error) {
    fails(400,fn()=>$publish($error+$fullConfig,2));
}
foreach ([['start'=>'2026-02-29'],['start'=>'2027-01-04'],['weekly'=>'forest'],['title'=>'other'],
    ['text'=>'no'],['task'=>'no'],['gift'=>'no'],['bonus'=>'no']] as $error) {
    fails(400,fn()=>$publish(['events'=>[$error+$event]]+$fullConfig,2));
}
ensure($publish($fullConfig,2)['config']===$fullConfig,'Calendar publish');
ensure($publish($config,3)['config']==$fullConfig,'Legacy request dropped new fields');
foreach (['2026-12-31','2027-01-03','2027-01-04','2026-12-30'] as $date) {
    $live=theatre_current($fullConfig,$date);
    $active=in_array($date,[$event['start'],$event['end']],true);
    ensure(!isset($live['events']) && !isset($live['task']) && !$live['features']['name'],'Unintended settings');
    ensure($live['eventLabel']===($active ? THEATRE_HOLIDAYS['newyear'] : ''),'Holiday label');
    ensure($live['taskLabel']===($active ? THEATRE_TASKS['jump'] : ''),'Task label');
    ensure($live['weekly']===($active ? 'sea':'night') && $live['bonus']===($active?'friend':'stage'),'Calendar interval');
}
$empty=['revision'=>0,'album'=>['movies'=>[],'books'=>[]]];
$scene=['scene'=>'winter','actors'=>['cat','panda'],'effect'=>'bubbles','idea'=>1,
    'paths'=>[[[198,404],[120,122]],[[762,404],[840,478]]],'costumes'=>['none','hat']];
$movie=['scenes'=>[$scene],'transition'=>'fade','music'=>false,'sfx'=>true];
$page=['scene'=>'forest','actors'=>['bunny','bear'],'phrase'=>11];
$album=['movies'=>[$movie],'books'=>[['pages'=>[$page]]]];
ensure($load(2)===$empty,'Nonempty first read');
fails(401,fn()=>$load(9));
fails(400,fn()=>$load(1,4));
fails(400,fn()=>theatre_dispatch($db,2,['action'=>'load','profile'=>0,'user'=>1]));
foreach ([['title'=>'no'],['movies'=>array_fill(0,5,$movie)],['books'=>[['pages'=>array_fill(0,7,$page)]]],
    ['books'=>[['pages'=>[['phrase'=>12]+$page]]]],['movies'=>[['voice'=>'no']+$movie]],
    ['movies'=>[['music'=>1]+$movie]],['movies'=>[['scenes'=>[]]+$movie]],
    ['movies'=>[['scenes'=>array_fill(0,7,$scene)]+$movie]],
    ['movies'=>[['transition'=>'slide']+$movie]],['books'=>[['pages'=>[['text'=>'no']+$page]]]]] as $error) {
    fails(400,fn()=>$save($error+$album));
}
foreach ([['phrase'=>12],['phrase'=>-1],['phrase'=>null],['phrase'=>'0'],['drawing'=>[]],['drawSlot'=>0],
    ['style'=>'other'],['style'=>null],['friend'=>'spark'],['friendSlot'=>1],['friend'=>'unknown','friendSlot'=>0],
    ['friend'=>'spark','friendSlot'=>2],['friend'=>'spark','friendSlot'=>'0'],['scene'=>'unknown'],['actors'=>['cat','cat']],['costumes'=>['none','scarf']],['effect'=>false],
    ['paths'=>[[[198,404],[121,122,123]],$scene['paths'][1]]],
    ['paths'=>[[[198,404],[120,121]],$scene['paths'][1]]],
    ['paths'=>[[[198,404],[120,122.5]],$scene['paths'][1]]],
    ['paths'=>[[[199,404],[120,122]],$scene['paths'][1]]],['idea'=>'1']] as $error) {
    fails(400,fn()=>$save(['movies'=>[['scenes'=>[$error+$scene]]+$movie]]+$album));
}
fails(400,fn()=>theatre_decode('{"album":{"movies":{},"books":[]}}'));
fails(400,fn()=>theatre_decode('{"album":{"movies":{"0":1},"books":[]}}'));
fails(400,fn()=>theatre_decode('invalid'));
fails(400,fn()=>$save($album,'0'));
$first=$save($album);
ensure($first===['revision'=>1,'album'=>$album] && $load(2)===$first,'Preserve hidden assets');
ensure($load(3)===$empty && $load(2,1)===$empty,'Family or profile leak');
fails(409,fn()=>$save($album));
ensure($save($empty['album'],1)['revision']===2,'Delete tombstone');
fails(409,fn()=>$save($album,1));
foreach ($scene['paths'] as $i=>$path) $scene['paths'][$i]=array_fill(0,42,$path[0]);
$scene['phrase']=11;
$scene+=['style'=>'stage','friend'=>'spark','friendSlot'=>1];
$full=['movies'=>array_fill(0,4,['scenes'=>array_fill(0,6,$scene)]+$movie),
    'books'=>array_fill(0,4,['pages'=>array_fill(0,6,$page)])];
$decoded=theatre_decode(json_encode(['action'=>'save','profile'=>3,'revision'=>0,'album'=>$full],JSON_THROW_ON_ERROR));
ensure(theatre_dispatch($db,2,$decoded)['album']===$full,'Maximum album rejected');
ensure($load(2,3)['album']===$full,'Maximum read rejected');
ensure(!str_contains(json_encode($studio('load')),'paths'),'Admin view cannot reveal albums');
fails(400,fn()=>$signal('name'));
fails(400,fn()=>theatre_count($db,['action'=>'count','event'=>'book','id'=>2],$cfg));
foreach (['HTTP_DNT','HTTP_SEC_GPC'] as $name) {
    $_SERVER[$name]='1'; $signal('play'); unset($_SERVER[$name]);
}
theatre_count($db,['action'=>'count','event'=>'play'],['presence_enabled'=>false]+$cfg);
$today=theatre_today();
foreach ([6,7,29,30] as $days) {
    studio_query($db,'INSERT INTO bukwosha_theatre_daily VALUES (?,?,?)',
        [$today->modify('-'.$days.' days')->format('Y-m-d'),'book',1]);
}
foreach (['play','play','video','gif','book'] as $event) $signal($event);
$totals=$studio('load')['totals'];
ensure(array_intersect_key($totals[1],array_flip(['play','video','gif','book']))===['play'=>2,'video'=>1,'gif'=>1,'book'=>1],'Bad daily totals or privacy opt-out');
ensure($totals[7]['book']===2 && $totals[30]['book']===4,'Date ranges');
ensure((int)$db->query('SELECT COUNT(*) FROM bukwosha_theatre_daily')->fetchColumn()===7,'Expired data');
fails(400,fn()=>$signal('registrations'));
$signals=['savefilm','savebook','drawing','namefilm','guest','member','login','cloud'];
foreach ($signals as $event) $signal($event);
$report=$studio('load')['totals'][1];
foreach ($signals as $event) ensure($report[$event]===1,'Missing signal '.$event);
ensure($report['registrations']===3,'Site registration total');
foreach ([-1,-6,-7,-29,-30,1] as $offset) {
    $time=$today->modify($offset.' days')->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');
    studio_query($db,'INSERT INTO bukwosha_auth_users (created_at) VALUES (?)',[$time]);
}
$periods=theatre_totals($db,$today);
ensure(array_column($periods,'registrations')===[3,5,7],'Moscow registration boundaries');
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=2');
ensure(!$db->query('SELECT 1 FROM bukwosha_theatre_albums')->fetchColumn(),'Orphan after account deletion');
echo "Theatre setup, catalogue, album isolation, strict fields, conflicts, deletion and totals OK\n";
