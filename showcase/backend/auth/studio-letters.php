<?php
declare(strict_types=1);
require_once __DIR__ . '/family-lib.php';

// The deploy excludes SQL files. This fixed statement runs only after admin confirmation.
const STUDIO_LETTERS_TABLE = <<<'SQL'
CREATE TABLE IF NOT EXISTS bukwosha_family_letters (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT UNSIGNED NOT NULL,
    position_no TINYINT UNSIGNED NOT NULL,
    message_json TEXT NOT NULL,
    digest CHAR(64) NOT NULL,
    published_at BIGINT UNSIGNED NOT NULL,
    is_read TINYINT UNSIGNED NOT NULL DEFAULT 0,
    UNIQUE (recipient_id, position_no),
    UNIQUE (recipient_id, digest),
    FOREIGN KEY (recipient_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL;

function studio_letters_setup(PDO $db): void
{
    $sql = STUDIO_LETTERS_TABLE;
    if ($db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
        $sql = str_replace('BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY',
            'INTEGER PRIMARY KEY AUTOINCREMENT', explode(' ENGINE=', $sql, 2)[0]);
    }
    $db->exec($sql);
}

function studio_letter_send(PDO $db, int $recipient, mixed $draft): void
{
    if (!is_array($draft)) throw new StudioError('invalid', 400);
    $message = studio_material(['slot'=>'parents'] + $draft);
    $json = json_encode($message, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    $digest = hash('sha256', $json);
    $used = [];
    $rows = studio_query($db, 'SELECT position_no,digest FROM bukwosha_family_letters WHERE recipient_id=?', [$recipient]);
    foreach ($rows as $row) {
        if ($row['digest'] === $digest) throw new StudioError('duplicate', 409);
        $used[] = (int)$row['position_no'];
    }
    $slots = array_diff(range(1,6), $used);
    if (!$slots) throw new StudioError('limit', 409);
    try {
        studio_query($db, 'INSERT INTO bukwosha_family_letters (recipient_id,position_no,message_json,digest,published_at)
            VALUES (?,?,?,?,?)', [$recipient,min($slots),$json,$digest,time()]);
    } catch (PDOException $e) {
        if (family_duplicate($e)) throw new StudioError('conflict', 409);
        throw $e;
    }
}

// The action names and storage are separate from broadcasts. No missing target can become a broadcast.
function studio_letters_dispatch(PDO $db, array $request): array
{
    $target = $request['targetId'] ?? null;
    $action = $request['action'] ?? '';
    if (!is_int($target) || $target < 1 || $target > 9007199254740991) throw new StudioError('invalid', 400);
    if (!studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$target])->fetchColumn()) {
        throw new StudioError('missing', 404);
    }
    if ($action === 'notices.letters.setup') {
        try {
            studio_letters_setup($db);
        } catch (PDOException $e) {
            throw new StudioError('setup', 503);
        }
    } elseif ($action === 'notices.letters.send') {
        studio_letter_send($db, $target, $request['draft'] ?? null);
    } elseif ($action === 'notices.letters.recall') {
        $id = $request['id'] ?? null;
        if (!is_int($id) || $id <= 0) throw new StudioError('invalid', 400);
        $deleted = studio_query($db, 'DELETE FROM bukwosha_family_letters WHERE recipient_id=? AND id=?', [$target,$id]);
        if (!$deleted->rowCount()) throw new StudioError('conflict', 409);
    } elseif ($action !== 'notices.letters.list') throw new StudioError('invalid', 400);
    $rows = family_letters($db, $target);
    // Do not expose the recipient's reading activity.
    return ['ready'=>$rows !== null,'items'=>array_map('family_message', $rows ?? [])];
}
