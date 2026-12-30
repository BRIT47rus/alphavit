<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';

const THEATRE_ACTORS = ['cat','bunny','fox','owl','panda','bear'];
const THEATRE_SCENES = ['forest','sea','night','winter'];
const THEATRE_COSTUMES = ['none','crown','hat','bow'];
const THEATRE_COUNTERS = ['play','video','gif','book'];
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

function theatre_config(mixed $config): array
{
    theatre_keys($config,['actors','scenes','weekly','gift']);
    theatre_choices($config['actors'],THEATRE_ACTORS,2,6);
    theatre_choices($config['scenes'],THEATRE_SCENES,1,4);
    // Guests must still have a scene and a complete cast after publication.
    theatre_assert(count(array_intersect($config['actors'],['cat','bunny','fox','owl']))>=2);
    theatre_assert((bool)array_intersect($config['scenes'],['forest','sea','night']));
    theatre_assert(in_array($config['weekly'],$config['scenes'],true));
    theatre_assert(in_array($config['gift'],THEATRE_COSTUMES,true));
    return $config;
}

function theatre_settings(PDO $db): array
{
    $row=$db->query('SELECT revision,config_json FROM bukwosha_theatre_settings WHERE id=1')->fetch();
    $config=$row ? theatre_config(theatre_decode($row['config_json'])) :
        ['actors'=>THEATRE_ACTORS,'scenes'=>THEATRE_SCENES,'weekly'=>'forest','gift'=>'none'];
    return ['revision'=>(int)($row['revision'] ?? 0),'config'=>$config];
}

function theatre_public(PDO $db): array
{
    if (!theatre_ready($db)) return ['enabled'=>false];
    return ['enabled'=>true,'config'=>theatre_settings($db)['config']];
}

function theatre_scene(mixed $scene): void
{
    $keys=['scene','actors','effect','idea','paths'];
    if (isset($scene['phrase'])) {
        $keys[]='phrase';
        theatre_assert(is_int($scene['phrase']) && $scene['phrase']>=0 && $scene['phrase']<=11);
    }
    if (isset($scene['costumes'])) $keys[]='costumes';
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

function theatre_totals(PDO $db): array
{
    $today=theatre_today();
    $totals=[];
    $dates=[];
    foreach ([1,7,30] as $n) {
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
        $values=theatre_config($request['config']);
        theatre_write($db,$rev,
            'INSERT INTO bukwosha_theatre_settings (config_json,id,revision) VALUES (?,1,1)',
            'UPDATE bukwosha_theatre_settings SET config_json=?,revision=revision+1 WHERE id=1 AND revision=?',
            json_encode($values,JSON_THROW_ON_ERROR),[]);
    }
    return ['ready'=>true,'tracking'=>studio_tracking($config),'totals'=>theatre_totals($db)]
        + theatre_settings($db);
}
