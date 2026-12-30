<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';

const FAMILY_AVATARS = [
    'star-d1', 'letter-a-13', 'book-glasses-8', 'brushes-e3', 'beret-23', 'wink-c2',
    'sleep-q1', 'numbers-r3', 'face-1', 'open-book-10', 'paint-22', 'book-scarf-18',
];

function family_duplicate(PDOException $error): bool
{
    return ($error->errorInfo[1] ?? 0) === 1062 || str_contains($error->getMessage(), 'UNIQUE constraint failed');
}

function family_message(array $row): array
{
    $message = studio_material(json_decode($row['message_json'], true, 4, JSON_THROW_ON_ERROR));
    unset($message['slot']);
    return ['id'=>(int)$row['id'], 'publishedAt'=>(int)$row['published_at']] + $message;
}

function family_identity(PDO $db, int $user): array
{
    $row = studio_query($db, 'SELECT p.nickname,p.avatar,p.revision FROM bukwosha_auth_users u
        LEFT JOIN bukwosha_family_profiles p ON p.user_id=u.id WHERE u.id=?', [$user])->fetch(PDO::FETCH_ASSOC);
    if (!$row) throw new StudioError('unauthorized', 401);
    return ['nickname'=>$row['nickname'] ?? '', 'avatar'=>$row['avatar'] ?? FAMILY_AVATARS[0],
        'revision'=>(int)$row['revision']];
}

function family_save_identity(PDO $db, int $user, array $request): array
{
    $revision = $request['revision'] ?? null;
    $nickname = studio_text($request['nickname'] ?? null, 0, 24);
    $avatar = $request['avatar'] ?? null;
    if (!is_int($revision) || $revision < 0 || !in_array($avatar, FAMILY_AVATARS, true)
        || ($nickname !== '' && !preg_match("/^[\p{L}\p{N}][\p{L}\p{N} ._'’-]*$/uD", $nickname))) {
        throw new StudioError('invalid', 400);
    }
    try {
        if ($revision === 0) {
            studio_query($db, 'INSERT INTO bukwosha_family_profiles (nickname,avatar,user_id,revision)
                VALUES (?,?,?,1)', [$nickname,$avatar,$user]);
        } else {
            $changed = studio_query($db, 'UPDATE bukwosha_family_profiles SET nickname=?,avatar=?,revision=revision+1
                WHERE user_id=? AND revision=?', [$nickname,$avatar,$user,$revision]);
            if (!$changed->rowCount()) throw new StudioError('conflict', 409);
        }
    } catch (PDOException $e) {
        if (family_duplicate($e)) throw new StudioError('conflict', 409);
        throw $e;
    }
    return ['profile'=>['nickname'=>$nickname, 'avatar'=>$avatar, 'revision'=>$revision+1]];
}

function family_read_notice(PDO $db, int $user, mixed $id): void
{
    if (!is_int($id) || $id <= 0) throw new StudioError('invalid', 400);
    $db->beginTransaction();
    try {
        // Serialize marking a notice with retiring it and clearing its receipts.
        $lock = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        if (!studio_query($db, 'SELECT id FROM bukwosha_family_notices WHERE id=? AND active_slot IS NOT NULL'.$lock,
            [$id])->fetchColumn()) throw new StudioError('gone', 409);
        try {
            studio_query($db, 'INSERT INTO bukwosha_family_reads (notice_id,user_id) VALUES (?,?)', [$id,$user]);
        } catch (PDOException $e) {
            if (!family_duplicate($e)) throw $e;
        }
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

// Personal letters are optional. The nine-table installation still handles shared news.
function family_letters(PDO $db, int $user, bool $summary = false): ?array
{
    try {
        $columns = $summary ? 'is_read' : 'id, published_at, message_json, is_read';
        return studio_query($db, "SELECT $columns FROM bukwosha_family_letters
            WHERE recipient_id=? ORDER BY id DESC LIMIT 6", [$user])->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
        if ($e->getCode() === '42S02' || str_contains($e->getMessage(), 'no such table')) return null;
        throw $e;
    }
}

function family_settings(PDO $db, int $user, array $request): array
{
    $action = $request['action'] ?? '';
    $profile = family_identity($db, $user);
    if ($action === 'profile') return family_save_identity($db, $user, $request);
    if ($action === 'read') family_read_notice($db, $user, $request['id'] ?? null);
    elseif ($action === 'readLetter') {
        $id = $request['id'] ?? null;
        if (!is_int($id) || $id <= 0) throw new StudioError('invalid', 400);
        $mark = studio_query($db, 'UPDATE bukwosha_family_letters SET is_read=1 WHERE id=? AND recipient_id=?', [$id,$user]);
        if (!$mark->rowCount() && !studio_query($db, 'SELECT id FROM bukwosha_family_letters
            WHERE id=? AND recipient_id=?', [$id,$user])->fetchColumn()) throw new StudioError('gone', 409);
    } elseif (!in_array($action, ['summary','load'], true)) throw new StudioError('invalid', 400);
    $letters = family_letters($db, $user, $action === 'summary') ?? [];
    $query = ' FROM bukwosha_family_notices n LEFT JOIN bukwosha_family_reads r ON r.notice_id=n.id
        AND r.user_id=? WHERE n.active_slot IS NOT NULL';
    if ($action === 'summary') {
        // No name or message bodies on pages outside the cabinet.
        return ['avatar'=>$profile['revision'] ? $profile['avatar'] : '',
            'unread'=>count(array_filter($letters, static fn($row) => !$row['is_read']))
                + (int)studio_query($db, 'SELECT COUNT(*)'.$query.' AND r.notice_id IS NULL', [$user])->fetchColumn()];
    }
    $notices = [];
    foreach ($letters as $row) {
        $notices[] = family_message($row) + ['personal'=>true,'read'=>(bool)$row['is_read']];
    }
    $rows = studio_query($db, 'SELECT n.*,r.user_id'.$query.' ORDER BY n.id DESC', [$user]);
    while ($row = $rows->fetch(PDO::FETCH_ASSOC)) {
        $notices[] = family_message($row) + ['read'=>$row['user_id'] !== null];
    }
    usort($notices, static fn($a, $b) => ($a['read'] <=> $b['read']) ?: ($b['publishedAt'] <=> $a['publishedAt']));
    return compact('profile','notices');
}
