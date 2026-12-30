<?php
declare(strict_types=1);
// In-memory only. No configuration, network, credentials or real payments.
require_once __DIR__ . '/../backend/auth/studio-summary.php';
require_once __DIR__ . '/../backend/auth/studio-retention.php';

function summary_check(bool $ok, string $why): void
{
    if (!$ok) throw new RuntimeException($why);
}

$db = new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY,created_at TIMESTAMP NOT NULL)');
$now = 1800000000;
$day = 86400;
$week = 7*$day;
foreach ([0,$week-1,$week,2*$week-1,2*$week,30*$day-1,30*$day,60*$day-1,60*$day] as $i=>$ago) {
    studio_query($db,'INSERT INTO bukwosha_auth_users VALUES (?,?)',[$i+1,gmdate('Y-m-d H:i:s',$now-$ago)]);
}
$config = ['site_admin_ids'=>[1,999],'council_moderator_ids'=>[2],'presence_enabled'=>true];
$load = ['action'=>'summary.load'];
foreach ([[2,$load,403],[999,$load,403],[1,['action'=>'summary.setup'],400],[1,$load+['user'=>2],400]] as [$user,$request,$status]) {
    try {
        studio_summary_dispatch($db,$user,$request,$config);
        throw new RuntimeException('Disallowed request accepted');
    } catch (StudioError $e) {
        summary_check($e->getCode()===$status,'Unexpected error code');
    }
}
$before = studio_dispatch($db,1,$load,$config);
summary_check(count($before['modules'])===11 && !array_diff($before['modules'],['missing']),'Absent modules are optional');
summary_check((int)$db->query("SELECT COUNT(*) FROM sqlite_master WHERE type='table'")->fetchColumn()===1,'Loading must not install modules');
$basic = studio_summary_numbers($db,$before['modules'],$now);
summary_check($basic['accounts']===9 && $basic['saved']===null && $basic['paid']===null
    && $basic['expiring']===null && $basic['gifts']===null && $basic['retention']===null && $basic['converted']===null,
    'Absent integrations do not mean zero families');
studio_retention_visit($db,1,$now); // Legacy schema has no random account key.
summary_check($basic['registrations'] === [
    ['days'=>7,'current'=>2,'previous'=>2], ['days'=>30,'current'=>6,'previous'=>2],
], 'Equal rolling windows, no overlapping endpoints');

$db->exec("CREATE TABLE bukwosha_site_progress(user_id INTEGER PRIMARY KEY,data_json TEXT);
    INSERT INTO bukwosha_site_progress VALUES (1,'private-1'),(7,'private-2');
    CREATE TABLE bukwosha_studio_passes(user_id INTEGER,revision INTEGER,starts_at INTEGER,ends_at INTEGER);
    CREATE TABLE bukwosha_account_payments(payment_id TEXT PRIMARY KEY,user_id INTEGER);
    CREATE TABLE paid_users(yookassa_payment_id TEXT PRIMARY KEY,status TEXT,access_code TEXT,expires_at INTEGER);
    CREATE TABLE device_activations(access_code TEXT)");
foreach (['family_profiles','family_notices','family_reads','family_letters','council_posts','council_marks',
    'studio_promos','studio_redemptions','studio_promo_attempts','studio_content','studio_tales',
    'studio_presence','studio_daily','studio_dedup'] as $table) {
    $db->exec("CREATE TABLE bukwosha_$table(id INTEGER PRIMARY KEY)");
}
$modules = studio_summary_modules($db,$config);
summary_check(count($modules)===11 && count(array_diff($modules,['ready']))===0,'All modules ready');
$empty = studio_summary_numbers($db,$modules,$now);
summary_check($empty['paid']===0 && $empty['expiring']===0 && $empty['gifts']===0,'Installed with no subscriptions');
foreach ([[1,'paid','old',1],[1,'paid','extended',2300000000],[2,'paid','last',$week],
    [3,'paid','expired',0],[4,'paid',null,1],[5,'pending','unconfirmed',1],[null,'paid','unlinked',1]] as $i=>[$user,$state,$code,$offset]) {
    $payment = 'private-'.$i;
    studio_query($db,'INSERT INTO paid_users VALUES (?,?,?,?)',[$payment,$state,$code,$now+$offset]);
    if ($user) studio_query($db,'INSERT INTO bukwosha_account_payments VALUES (?,?)',[$payment,$user]);
}
foreach ([[1,1,0,100],[3,1,0,100],[4,1,-100,100],[4,2,0,0],[5,1,1,100],[6,1,-100,0]] as [$user,$rev,$start,$end]) {
    studio_query($db,'INSERT INTO bukwosha_studio_passes VALUES (?,?,?,?)',[$user,$rev,$now+$start,$now+$end]);
}
$report = studio_summary_numbers($db,$modules,$now);
summary_check($report===[
    'asOf'=>$now,'accounts'=>9,'saved'=>2,'paid'=>2,'expiring'=>1,'gifts'=>1,
    'registrations'=>$basic['registrations'],'modules'=>$modules,'converted'=>null,'retention'=>null,
], 'Aggregate counts only. Latest payment and gift revisions, including expiry and scheduled starts');
$db->exec('ALTER TABLE paid_users ADD COLUMN paid_at DATETIME');
studio_query($db,'UPDATE paid_users SET paid_at=?',[gmdate('Y-m-d H:i:s',$now)]);
studio_query($db,"UPDATE paid_users SET paid_at=? WHERE yookassa_payment_id='private-2'",[gmdate('Y-m-d H:i:s',$now-$week)]);
studio_query($db,"UPDATE paid_users SET paid_at=? WHERE yookassa_payment_id='private-3'",[gmdate('Y-m-d H:i:s',$now-10)]);
$report = studio_summary_numbers($db,$modules,$now);
summary_check($report['converted']===2,'Count first cabinet once across renewals and the expired third one. Exclude second paid before signup, missing code, pending, gifts and unlinked');
studio_query($db,"UPDATE paid_users SET paid_at=? WHERE yookassa_payment_id='private-3'",[gmdate('Y-m-d H:i:s',$now+1)]);
summary_check(studio_summary_numbers($db,$modules,$now)['converted']===1,'Ignore future payment timestamps');
$disabled = studio_summary_modules($db,['site_admin_ids'=>[1],'council_moderator_ids'=>[999]]);
summary_check($disabled['online']==='disabled' && $disabled['stats']==='waiting' && $disabled['council']==='disabled',
    'Absent consent to counting or inactive moderator');
$db->exec('DROP TABLE bukwosha_studio_daily; DROP TABLE bukwosha_studio_dedup;
    CREATE TABLE bukwosha_studio_daily(counted_on DATE,counter TEXT,total INTEGER,PRIMARY KEY(counted_on,counter));
    CREATE TABLE bukwosha_studio_dedup(token TEXT PRIMARY KEY,expires_at INTEGER);
    ALTER TABLE bukwosha_auth_users ADD COLUMN account_key TEXT');
$start = strtotime('2026-12-29 00:00:00 +0300');
$eve = $start+$day-1;
$zero = ['families'=>0,'returned'=>0];
foreach ([10=>$eve,11=>$eve,12=>$eve,13=>$eve+1,14=>$eve] as $user=>$stamp) {
    studio_query($db,'INSERT INTO bukwosha_auth_users VALUES (?,?,?)',[$user,gmdate('Y-m-d H:i:s',$stamp),bin2hex(random_bytes(16))]);
}
foreach ([10,11,10,13,999] as $user) studio_retention_visit($db,$user,$eve);
summary_check((int)$db->query('SELECT COUNT(*) FROM bukwosha_studio_dedup')->fetchColumn()===2,
    'One enrollment per existing cabinet, excluding a future signup');
foreach ([11,11,12,13] as $user) studio_retention_visit($db,$user,$eve+1);
summary_check(studio_summary_retention($db,$eve+$day)===['d1'=>$zero,'d7'=>$zero],
    'Never report a partial D1, even one second before Moscow midnight');
summary_check((int)$db->query('SELECT MIN(expires_at) FROM bukwosha_studio_dedup')->fetchColumn()===$start+2*$day,
    'Return token valid until midnight');
studio_stats_cleanup($db,$start+2*$day);
studio_retention_visit($db,10,$start+2*$day);
summary_check(studio_summary_retention($db,$start+2*$day)===['d1'=>['families'=>2,'returned'=>1],'d7'=>$zero],
    'D1 uses calendar dates, excludes later visits and requires enrollment');
foreach ([10,10,12] as $user) studio_retention_visit($db,$user,$start+$week);
summary_check(studio_summary_retention($db,$eve+$week)===['d1'=>['families'=>3,'returned'=>1],'d7'=>$zero],
    'Do not count immature D7 even if a return was recorded');
studio_stats_cleanup($db,$start+8*$day);
summary_check((int)$db->query('SELECT COUNT(*) FROM bukwosha_studio_dedup')->fetchColumn()===1,
    'Only the younger cohort retains its key after seven completed days');
$later = studio_summary_numbers($db,$modules,$start+8*$day);
summary_check($later['retention']===['d1'=>['families'=>3,'returned'=>1],'d7'=>['families'=>2,'returned'=>1]],
    'D7 is independent of D1, deduplicated and uses only eligible cohorts');
summary_check(studio_summary_numbers($db,$disabled,$start+8*$day)['retention']===null,'Tracking disabled hides retention');
studio_stats_cleanup($db,$start+9*$day);
summary_check((int)$db->query('SELECT COUNT(*) FROM bukwosha_studio_dedup')->fetchColumn()===0,'All family markers expire');
summary_check(studio_summary_retention($db,$start+30*$day)===['d1'=>['families'=>1,'returned'=>0],'d7'=>['families'=>1,'returned'=>0]],
    'Window excludes stale counters even before cleanup. A true zero differs from an immature cohort');
// A failed increment must not strand the token and prevent a later retry.
$db->exec("CREATE TRIGGER broken_counter BEFORE INSERT ON bukwosha_studio_daily BEGIN SELECT RAISE(FAIL,'offline'); END");
try {
    studio_retention_visit($db,14,$eve);
    throw new RuntimeException('Missing counter failure');
} catch (PDOException $e) {
    summary_check(!$db->inTransaction() && !(int)$db->query('SELECT COUNT(*) FROM bukwosha_studio_dedup')->fetchColumn(),
        'Token rolls back with a failed daily increment');
}
$db->exec('DROP TRIGGER broken_counter');
$db->exec('DROP TABLE bukwosha_studio_promo_attempts; DROP TABLE bukwosha_family_letters');
$partial = studio_summary_modules($db,$config);
summary_check($partial['promos']==='missing' && $partial['letters']==='missing'
    && $partial['gifts']==='ready' && $partial['profiles']==='ready','Optional modules independent');
$db->exec('DROP TABLE paid_users');
$partial = studio_summary_modules($db,$config);
$report = studio_summary_numbers($db,$partial,$now);
summary_check($partial['payments']==='missing' && $partial['gifts']==='waiting' && $report['paid']===null
    && $report['gifts']===null && $report['saved']===2,'Payment dependency unavailable');
echo "Studio summary OK\n";
