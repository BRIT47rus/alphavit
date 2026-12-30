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
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY)');
$db->exec('INSERT INTO bukwosha_auth_users VALUES (1),(2),(3)');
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
ensure(theatre_public($db)===['enabled'=>true,'config'=>$data['config']],'Initial config');
ensure($data['tracking'] && $data['revision']===0,'Initial stats');
$config=['scenes'=>['sea','night'],'actors'=>['fox','owl','bear'],'weekly'=>'night','gift'=>'bow'];
$publish=fn($values,$revision=0)=>$studio('publish',['config'=>$values,'revision'=>$revision]);
foreach ([['weekly'=>'forest'],['actors'=>['panda','bear']],['actors'=>['fox','fox']],['gift'=>'invalid'],
    ['extra'=>true],['scenes'=>['winter'],'weekly'=>'winter']] as $error) {
    fails(400,fn()=>$publish($error+$config));
}
ensure($publish($config)['revision']===1,'Publish default revision');
fails(409,fn()=>$publish($config));
ensure($publish($config,1)['revision']===2,'Second publish');
fails(409,fn()=>$publish($config,1));
ensure($studio('setup',['confirmed'=>true])['config']===$config,'Repeated setup reset choices');
ensure(theatre_public($db)===['enabled'=>true,'config'=>$config],'Unintended public data');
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
    ['scene'=>'unknown'],['actors'=>['cat','cat']],['costumes'=>['none','scarf']],['effect'=>false],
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
ensure($totals[1]===['play'=>2,'video'=>1,'gif'=>1,'book'=>1],'Bad daily totals or privacy opt-out');
ensure($totals[7]['book']===2 && $totals[30]['book']===4,'Date ranges');
ensure((int)$db->query('SELECT COUNT(*) FROM bukwosha_theatre_daily')->fetchColumn()===7,'Expired data');
$db->exec('DELETE FROM bukwosha_auth_users WHERE id=2');
ensure(!$db->query('SELECT 1 FROM bukwosha_theatre_albums')->fetchColumn(),'Orphan after account deletion');
echo "Theatre setup, catalogue, album isolation, strict fields, conflicts, deletion and totals OK\n";
