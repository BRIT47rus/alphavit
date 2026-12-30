<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';

const THEATRE_ACTORS = ['cat','bunny','fox','owl','panda','bear'];
const THEATRE_SCENES = ['forest','sea','night','winter'];
const THEATRE_COSTUMES = ['none','crown','hat','bow'];
const THEATRE_COUNTERS = ['play','video','gif','book','savefilm','savebook','drawing','namefilm','guest','member','login','cloud'];
const THEATRE_TASKS = [
    'default'=>'По сюжету',
    'together'=>'Нарисуйте две дорожки так, чтобы друзья встретились в центре.',
    'surprise'=>'Покажите, как один друг готовит сюрприз для другого.',
    'chase'=>'Пусть один друг догонит другого, а потом они поменяются местами.',
    'mirror'=>'Пусть один герой придумает танец, а второй повторит его.',
    'jump'=>'Покажите, как друзья перепрыгивают через лужу и встречаются.',
];
const THEATRE_HOLIDAYS = [
    'newyear'=>'Новогодняя премьера','spring'=>'Праздник весны','friends'=>'День друзей',
    'summer'=>'Летние каникулы','school'=>'День знаний','family'=>'Семейный праздник',
    'winter'=>'Зимние чудеса','autumn'=>'Золотая осень',
];
const THEATRE_DEFAULTS = [
    'task'=>'default','bonus'=>'none','events'=>[],
    'features'=>['name'=>true,'drawing'=>true,'adapt'=>true],
];
const THEATRE_LIMIT = 32768;

// *.sql is intentionally excluded from FTP. These three fixed statements match theatre.sql.
const THEATRE_SQL = [
<<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_theatre_settings (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
    revision INT UNSIGNED NOT NULL,
    config_json TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_theatre_albums (
    user_id BIGINT UNSIGNED NOT NULL,
    profile_no TINYINT UNSIGNED NOT NULL,
    revision INT UNSIGNED NOT NULL,
    album_json TEXT NOT NULL,
    PRIMARY KEY (user_id, profile_no),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL,
<<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_theatre_daily (
    counted_on DATE NOT NULL,
    counter VARCHAR(12) NOT NULL,
    amount BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (counted_on, counter)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL,
];

function theatre_ready(PDO $db): bool
{
    try {
        $db->query('SELECT s.config_json,a.album_json,d.counter FROM bukwosha_theatre_settings s,
            bukwosha_theatre_albums a,bukwosha_theatre_daily d WHERE 1=0');
        return true;
    } catch (PDOException $e) {
        if ($e->getCode()==='42S02' || str_contains($e->getMessage(), 'no such table')) return false;
        throw $e;
    }
}

function theatre_assert(bool $ok): void
{
    if (!$ok) throw new StudioError('invalid',400);
}

// Keep JSON objects distinct from lists, including {} versus [] and numeric-key objects.
function theatre_fields(mixed $value): mixed
{
    if (is_object($value)) {
        $value=(array)$value;
        theatre_assert(!array_is_list($value));
    }
    return is_array($value) ? array_map('theatre_fields',$value) : $value;
}

function theatre_decode(string $json): array
{
    theatre_assert(strlen($json)<=THEATRE_LIMIT);
    $request=json_decode($json,false,14);
    theatre_assert(is_object($request));
    return theatre_fields($request);
}

function theatre_keys(mixed $value, array $keys): void
{
    theatre_assert(is_array($value) && count($keys)===count($value) && !array_diff($keys,array_keys($value)));
}

function theatre_list(mixed $value, int $min, int $max): void
{
    theatre_assert(is_array($value) && array_is_list($value) && count($value)>=$min && count($value)<=$max);
}

function theatre_choices(mixed $items, array $allowed, int $min, int $max): void
{
    theatre_list($items,$min,$max);
    foreach ($items as $item) theatre_assert(in_array($item,$allowed,true));
    theatre_assert(count(array_unique($items))===count($items));
}

function theatre_challenge(array $choice, array $scenes): void
{
    theatre_assert(in_array($choice['weekly'],$scenes,true));
    theatre_assert(in_array($choice['gift'],THEATRE_COSTUMES,true));
    theatre_assert(in_array($choice['bonus'],['none','stage','friend'],true));
    theatre_assert(in_array($choice['task'],array_keys(THEATRE_TASKS),true));
}

function theatre_date(mixed $date): void
{
    theatre_assert(is_string($date) && preg_match('/^20\d\d-\d\d-\d\d$/D',$date)===1);
    [$y,$m,$d]=array_map('intval',explode('-',$date));
    theatre_assert(checkdate($m,$d,$y));
}

// Keep reading the original four-field config, including a publish from a cached editor.
function theatre_config(mixed $config, array $previous=THEATRE_DEFAULTS): array
{
    $keys=['actors','scenes','weekly','gift'];
    if (is_array($config) && count($config)===4) {
        theatre_keys($config,$keys);
        $config+=array_intersect_key($previous,THEATRE_DEFAULTS);
    }
    theatre_keys($config,[...$keys,...array_keys(THEATRE_DEFAULTS)]);
    theatre_choices($config['actors'],THEATRE_ACTORS,2,6);
    theatre_choices($config['scenes'],THEATRE_SCENES,1,4);
    // Guests must still have a scene and a complete cast after publication.
    theatre_assert(count(array_intersect($config['actors'],['cat','bunny','fox','owl']))>=2);
    theatre_assert((bool)array_intersect($config['scenes'],['forest','sea','night']));
    theatre_challenge($config,$config['scenes']);
    theatre_keys($config['features'],array_keys(THEATRE_DEFAULTS['features']));
    foreach ($config['features'] as $enabled) theatre_assert(is_bool($enabled));
    theatre_list($config['events'],0,6);
    $checked=[];
    foreach ($config['events'] as $event) {
        theatre_keys($event,['title','start','end','weekly','task','gift','bonus']);
        theatre_assert(in_array($event['title'],array_keys(THEATRE_HOLIDAYS),true));
        theatre_challenge($event,$config['scenes']);
        theatre_date($event['start']);
        theatre_date($event['end']);
        theatre_assert($event['start']<=$event['end']);
        foreach ($checked as $other) {
            theatre_assert($other['end']<$event['start'] || $event['end']<$other['start']);
        }
        $checked[]=$event;
    }
    return $config;
}

function theatre_settings(PDO $db): array
{
    $row=$db->query('SELECT revision,config_json FROM bukwosha_theatre_settings WHERE id=1')->fetch();
    $config=$row ? theatre_config(theatre_decode($row['config_json'])) :
        ['actors'=>THEATRE_ACTORS,'scenes'=>THEATRE_SCENES,'weekly'=>'forest','gift'=>'none']+THEATRE_DEFAULTS;
    return ['revision'=>(int)($row['revision'] ?? 0),'config'=>$config];
}

// Only the active choices belong on a public page. No drafts or future dates.
function theatre_current(array $config, string $today): array
{
    $choice=$config;
    $eventLabel='';
    foreach ($config['events'] as $event) {
        if ($event['start']<=$today && $today<=$event['end']) {
            $choice=$event;
            $eventLabel=THEATRE_HOLIDAYS[$event['title']];
            break;
        }
    }
    return [
        'actors'=>$config['actors'],'scenes'=>$config['scenes'],'features'=>$config['features'],
        'weekly'=>$choice['weekly'],'gift'=>$choice['gift'],'bonus'=>$choice['bonus'],
        'taskLabel'=>$choice['task']==='default'?'':THEATRE_TASKS[$choice['task']],
        'eventLabel'=>$eventLabel,
    ];
}

function theatre_public(PDO $db): array
{
    if (!theatre_ready($db)) return ['enabled'=>false];
    return ['enabled'=>true,'config'=>theatre_current(theatre_settings($db)['config'],theatre_today()->format('Y-m-d'))];
}

function theatre_scene(mixed $scene): void
{
    $keys=['scene','actors','effect','idea','paths'];
    if (isset($scene['phrase'])) {
        $keys[]='phrase';
        theatre_assert(is_int($scene['phrase']) && $scene['phrase']>=0 && $scene['phrase']<=11);
    }
    if (isset($scene['costumes'])) $keys[]='costumes';
    if (isset($scene['style'])) {
        $keys[]='style';
        theatre_assert($scene['style']==='stage');
    }
    if (isset($scene['friend'])) {
        $keys[]='friend';
        $keys[]='friendSlot';
        theatre_assert($scene['friend']==='spark' && in_array($scene['friendSlot']??null,[0,1],true));
    }
    theatre_keys($scene,$keys);
    theatre_assert(in_array($scene['scene'],THEATRE_SCENES,true));
    theatre_assert(in_array($scene['effect'],['stars','hearts','bubbles'],true));
    theatre_assert(in_array($scene['idea'],[0,1],true));
    theatre_choices($scene['actors'],THEATRE_ACTORS,2,2);
    if (isset($scene['costumes'])) {
        theatre_list($scene['costumes'],2,2);
        foreach ($scene['costumes'] as $costume) theatre_assert(in_array($costume,THEATRE_COSTUMES,true));
    }
    theatre_list($scene['paths'],2,2);
    foreach ($scene['paths'] as $role=>$path) {
        theatre_list($path,2,42);
        theatre_assert($path[0]===[$role ? 762 : 198,404]);
        foreach ($path as $point) {
            theatre_list($point,2,2);
            [$x,$y]=$point;
            theatre_assert(is_int($x) && is_int($y) && $x>=120 && $x<=840 && $y>=122 && $y<=478);
        }
    }
}

// Editor visibility affects new choices only. Existing albums remain readable when a
// character is hidden. No free text, media, identifiers or original touch events.
function theatre_album(mixed $album): array
{
    theatre_keys($album,['movies','books']);
    theatre_list($album['movies'],0,4);
    theatre_list($album['books'],0,4);
    foreach ($album['movies'] as $movie) {
        theatre_keys($movie,['scenes','transition','music','sfx']);
        theatre_assert(in_array($movie['transition'],['fade','cut'],true));
        theatre_assert(is_bool($movie['music']) && is_bool($movie['sfx']));
        theatre_list($movie['scenes'],1,6);
        foreach ($movie['scenes'] as $scene) theatre_scene($scene);
    }
    foreach ($album['books'] as $book) {
        theatre_keys($book,['pages']);
        theatre_list($book['pages'],1,6);
        foreach ($book['pages'] as $page) {
            theatre_keys($page,['scene','actors','phrase']);
            theatre_assert(in_array($page['scene'],THEATRE_SCENES,true));
            theatre_choices($page['actors'],THEATRE_ACTORS,2,2);
            theatre_assert(is_int($page['phrase']) && $page['phrase']>=0 && $page['phrase']<=11);
        }
    }
    return $album;
}

// A conditional write is atomic even when two devices share their first save.
// An empty album retains its revision so an old tab cannot resurrect deleted works.
function theatre_write(PDO $db, int $revision, string $insert, string $update, string $json, array $keys): void
{
    if ($revision>0) {
        if (studio_query($db,$update,[$json,...$keys,$revision])->rowCount()!==1) {
            throw new StudioError('conflict',409);
        }
        return;
    }
    try {
        studio_query($db,$insert,[$json,...$keys]);
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? 0)===1062 || str_contains($e->getMessage(),'UNIQUE constraint failed')) {
            throw new StudioError('conflict',409);
        }
        throw $e;
    }
}

function theatre_dispatch(PDO $db, int $user, array $request): array
{
    if (!studio_query($db,'SELECT id FROM bukwosha_auth_users WHERE id=?',[$user])->fetchColumn()) {
        throw new StudioError('unauthorized',401);
    }
    if (!theatre_ready($db)) throw new StudioError('unavailable',503);
    $profile=$request['profile'] ?? null;
    theatre_assert(is_int($profile) && $profile>=0 && $profile<=3);
    if (($request['action'] ?? '')==='load') {
        theatre_keys($request,['action','profile']);
        $row=studio_query($db,'SELECT revision,album_json FROM bukwosha_theatre_albums
            WHERE user_id=? AND profile_no=?',[$user,$profile])->fetch();
        return ['revision'=>(int)($row['revision'] ?? 0),'album'=>$row
            ? theatre_album(theatre_decode($row['album_json'])) : ['movies'=>[],'books'=>[]]];
    }
    theatre_keys($request,['action','profile','revision','album']);
    $rev=$request['revision'];
    theatre_assert($request['action']==='save' && is_int($rev) && $rev>=0);
    $album=theatre_album($request['album']);
    theatre_write($db,$rev,
        'INSERT INTO bukwosha_theatre_albums (album_json,user_id,profile_no,revision) VALUES (?,?,?,1)',
        'UPDATE bukwosha_theatre_albums SET album_json=?,revision=revision+1 WHERE user_id=? AND profile_no=? AND revision=?',
        json_encode($album,JSON_THROW_ON_ERROR),[$user,$profile]);
    return ['revision'=>$rev+1,'album'=>$album];
}

function theatre_today(): DateTimeImmutable
{
    return new DateTimeImmutable('today',new DateTimeZone('Europe/Moscow'));
}

function theatre_count(PDO $db, array $request, array $config): array
{
    theatre_keys($request,['action','event']);
    theatre_assert($request['action']==='count' && in_array($request['event'],THEATRE_COUNTERS,true));
    if (studio_tracking($config) && ($_SERVER['HTTP_DNT'] ?? '')!=='1' && ($_SERVER['HTTP_SEC_GPC'] ?? '')!=='1'
        && theatre_ready($db)) {
        $today=theatre_today();
        $update=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'
            ? ' ON DUPLICATE KEY UPDATE amount=amount+1'
            : ' ON CONFLICT(counted_on,counter) DO UPDATE SET amount=amount+1';
        studio_query($db,'INSERT INTO bukwosha_theatre_daily (counted_on,counter,amount) VALUES (?,?,1)'.$update,
            [$today->format('Y-m-d'),$request['event']]);
        studio_query($db,'DELETE FROM bukwosha_theatre_daily WHERE counted_on<?',
            [$today->modify('-29 days')->format('Y-m-d')]);
    }
    return ['ok'=>true];
}

function theatre_totals(PDO $db, DateTimeImmutable $today): array
{
    $totals=[];
    $dates=[];
    $periods=[1,7,30];
    foreach ($periods as $n) {
        $dates[$n]=$today->modify('-'.($n-1).' days')->format('Y-m-d');
        $totals[$n]=array_fill_keys(THEATRE_COUNTERS,0);
    }
    $rows=studio_query($db,'SELECT counted_on,counter,amount FROM bukwosha_theatre_daily
        WHERE counted_on BETWEEN ? AND ?',[$dates[30],$dates[1]]);
    foreach ($rows as $row) {
        if (!in_array($row['counter'],THEATRE_COUNTERS,true)) continue;
        foreach ($dates as $days=>$date) {
            if ($row['counted_on']>=$date) $totals[$days][$row['counter']]+=(int)$row['amount'];
        }
    }
    // Anonymous workshop events cannot be attributed to an account. Show all-site
    // registrations separately, using the same Moscow calendar and no identity data.
    $stamp=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'
        ? 'UNIX_TIMESTAMP(created_at)' : "CAST(strftime('%s',created_at) AS INTEGER)";
    $query=$db->prepare("SELECT COUNT(CASE WHEN stamp>=? THEN 1 END),
        COUNT(CASE WHEN stamp>=? THEN 1 END), COUNT(*)
        FROM (SELECT $stamp AS stamp FROM bukwosha_auth_users) u WHERE stamp>=? AND stamp<?");
    foreach ($periods as $i=>$n) {
        $query->bindValue($i+1,$today->modify('-'.($n-1).' days')->getTimestamp(),PDO::PARAM_INT);
    }
    $query->bindValue(4,$today->modify('+1 day')->getTimestamp(),PDO::PARAM_INT);
    $query->execute();
    $counts=$query->fetch(PDO::FETCH_NUM);
    foreach ($periods as $i=>$n) $totals[$n]['registrations']=(int)$counts[$i];
    return $totals;
}

function theatre_admin(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config,$user)
        || !studio_query($db,'SELECT id FROM bukwosha_auth_users WHERE id=?',[$user])->fetchColumn()) {
        throw new StudioError('forbidden',403);
    }
    $action=$request['action'] ?? null;
    theatre_assert(in_array($action,['theatre.load','theatre.setup','theatre.publish'],true));
    if ($action==='theatre.setup') {
        theatre_keys($request,['action','confirmed']);
        theatre_assert($request['confirmed']===true);
        foreach (THEATRE_SQL as $sql) {
            if ($db->getAttribute(PDO::ATTR_DRIVER_NAME)==='sqlite') $sql=preg_replace('~ ENGINE=InnoDB[^;]+;~',';',$sql);
            $db->exec($sql);
        }
    }
    if ($action==='theatre.load') theatre_keys($request,['action']);
    if (!theatre_ready($db)) {
        if ($action==='theatre.load') return ['ready'=>false];
        throw new StudioError('unavailable',503);
    }
    if ($action==='theatre.publish') {
        theatre_keys($request,['action','revision','config']);
        $rev=$request['revision'];
        theatre_assert(is_int($rev) && $rev>=0);
        $values=theatre_config($request['config'],theatre_settings($db)['config']);
        theatre_write($db,$rev,
            'INSERT INTO bukwosha_theatre_settings (config_json,id,revision) VALUES (?,1,1)',
            'UPDATE bukwosha_theatre_settings SET config_json=?,revision=revision+1 WHERE id=1 AND revision=?',
            json_encode($values,JSON_THROW_ON_ERROR),[]);
    }
    $today=theatre_today();
    return ['ready'=>true,'tracking'=>studio_tracking($config),'totals'=>theatre_totals($db,$today),
        'today'=>$today->format('Y-m-d'),'tasks'=>THEATRE_TASKS,'holidays'=>THEATRE_HOLIDAYS]
        + theatre_settings($db);
}
