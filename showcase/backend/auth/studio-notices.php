<?php
declare(strict_types=1);
require_once __DIR__ . '/family-lib.php';

function studio_notices_send(PDO $db, mixed $draft): void
{
    if (!is_array($draft)) throw new StudioError('invalid', 400);
    $message = studio_material(['slot'=>'parents'] + $draft);
    $json = json_encode($message, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    $digest = hash('sha256', $json);
    $slots = [];
    foreach ($db->query('SELECT active_slot,active_digest FROM bukwosha_family_notices WHERE active_slot IS NOT NULL') as $item) {
        if ($item['active_digest'] === $digest) throw new StudioError('duplicate', 409);
        $slots[] = (int)$item['active_slot'];
    }
    $free = array_diff(range(1, 6), $slots);
    if (!$free) throw new StudioError('limit', 409);
    try {
        studio_query($db, 'INSERT INTO bukwosha_family_notices (message_json,published_at,active_slot,active_digest)
            VALUES (?,?,?,?)', [$json,time(),min($free),$digest]);
    } catch (PDOException $e) {
        if (family_duplicate($e)) throw new StudioError('conflict', 409);
        throw $e;
    }
}

function studio_notices_archive(PDO $db, mixed $id): void
{
    if (!is_int($id) || $id <= 0) throw new StudioError('invalid', 400);
    $db->beginTransaction();
    try {
        $changed = studio_query($db, 'UPDATE bukwosha_family_notices SET active_slot=NULL,active_digest=NULL
            WHERE id=? AND active_slot IS NOT NULL', [$id]);
        if (!$changed->rowCount()) throw new StudioError('conflict', 409);
        $count = studio_query($db, 'DELETE FROM bukwosha_family_reads WHERE notice_id=?', [$id])->rowCount();
        studio_query($db, 'UPDATE bukwosha_family_notices SET archived_reads=? WHERE id=?', [$count,$id]);
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

// Authorized by studio_dispatch. No mailing list and no per-family activity in this response.
function studio_notices_dispatch(PDO $db, int $user, array $request, array $config): array
{
    $action = $request['action'] ?? '';
    if ($action === 'notices.send') studio_notices_send($db, $request['draft'] ?? null);
    elseif ($action === 'notices.archive') studio_notices_archive($db, $request['id'] ?? null);
    elseif ($action !== 'notices.list') throw new StudioError('invalid', 400);
    $rows = $db->query('SELECT n.*, (SELECT COUNT(*) FROM bukwosha_family_reads r WHERE r.notice_id=n.id) AS marks
        FROM bukwosha_family_notices n ORDER BY n.active_slot IS NULL, n.id DESC LIMIT 26');
    $items = [];
    $archived = 0;
    foreach ($rows as $row) {
        $active = $row['active_slot'] !== null;
        if (!$active && ++$archived > 20) break;
        $items[] = family_message($row) + ['active'=>$active, 'reads'=>(int)($active ? $row['marks'] : $row['archived_reads'])];
    }
    return ['items'=>$items];
}
