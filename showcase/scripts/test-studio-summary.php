<?php
declare(strict_types=1);
// In-memory only. No configuration, network, credentials or real payments.
require_once __DIR__ . '/../backend/auth/studio-summary.php';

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
    && $basic['expiring']===null && $basic['gifts']===null,'Absent integrations do not mean zero families');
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
    'registrations'=>$basic['registrations'],'modules'=>$modules,
], 'Aggregate counts only. Latest payment and gift revisions, including expiry and scheduled starts');
$disabled = studio_summary_modules($db,['site_admin_ids'=>[1],'council_moderator_ids'=>[999]]);
summary_check($disabled['online']==='disabled' && $disabled['stats']==='waiting' && $disabled['council']==='disabled',
    'Absent consent to counting or inactive moderator');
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
