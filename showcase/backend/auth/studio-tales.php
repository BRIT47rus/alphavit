<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';

function studio_tale_text(array $draft): array
{
    $title = studio_text($draft['title'] ?? null, 2, 110);
    $body = studio_text($draft['body'] ?? null, 20, 70000, true);
    if (substr_count($body, "\n") > 4000) throw new StudioError('invalid', 400);
    return [$title, $body];
}

function studio_tale_path(mixed $value): string
{
    if (!is_string($value) || strlen($value) > 160
        || !preg_match('~^/skazki/(narodnye|avtorskie|zarubezh)/[a-z0-9-]+/$~D', $value)) {
        throw new StudioError('invalid', 400);
    }
    return $value;
}

// The build only includes plain Russian tales here. A renamed or retired
// original may still be unpublished, copied into a new tale, or deleted.
function studio_tale_check_source(string $path, string $title, ?array $sources): void
{
    if ($path === '') return;
    studio_tale_path($path);
    if ($sources === null) {
        $file = __DIR__ . '/../js/tale-sources.json';
        if (!is_readable($file)) throw new StudioError('source', 409);
        $sources = json_decode(file_get_contents($file), true, 4, JSON_THROW_ON_ERROR);
    }
    foreach ($sources as $row) {
        if ($row['path'] === $path && $row['title'] === $title) return;
    }
    throw new StudioError('source', 409);
}

// Fetch long texts only for the selected tale. Never send these rows to guests.
function studio_tales_items(PDO $db, int $id = 0): array
{
    $items = [];
    $fields = $id ? ', draft_body, live_body' : '';
    $where = $id ? ' WHERE id=?' : ' ORDER BY updated_at DESC, id DESC';
    $sql = "SELECT id, revision, source_path, draft_title, live_title, updated_at $fields
        FROM bukwosha_studio_tales" . $where;
    foreach (studio_query($db, $sql, $id ? [$id] : []) as $row) {
        $draft = ['title' => $row['draft_title']];
        $live = $row['live_title'] === null ? null : ['title' => $row['live_title']];
        if ($id) {
            $draft['body'] = $row['draft_body'];
            if ($live !== null) $live['body'] = $row['live_body'];
        }
        $items[] = [
            'id' => (int) $row['id'], 'revision' => (int) $row['revision'],
            'path' => $row['source_path'] ?? '', 'draft' => $draft, 'live' => $live,
            'updatedAt' => (int) $row['updated_at'],
        ];
    }
    return $items;
}

function studio_tales_change(PDO $db, array $request, ?array $sources = null): int
{
    $action = $request['action'] ?? '';
    $id = $request['id'] ?? null;
    $revision = $request['revision'] ?? null;
    if (!is_int($id) || $id < 0 || !is_int($revision) || $revision < 0 || ($id === 0) !== ($revision === 0)
        || ($id === 0 && $action !== 'tales.save')) throw new StudioError('invalid', 400);

    $now = time();
    if ($action === 'tales.save') {
        if (!is_array($request['draft'] ?? null) || !is_string($request['path'] ?? null)) {
            throw new StudioError('invalid', 400);
        }
        [$title, $body] = studio_tale_text($request['draft']);
        $path = $request['path'];
        studio_tale_check_source($path, $title, $sources);
        if (!$id) {
            studio_query($db, 'INSERT INTO bukwosha_studio_tales
                (revision, source_path, draft_title, draft_body, updated_at) VALUES (1, ?, ?, ?, ?)',
                [$path === '' ? null : $path, $title, $body, $now]);
            return (int) $db->lastInsertId();
        }
    }

    // Every mutation is conditional on the same revision, including deletion
    // and publication. Publish only data already saved in the draft columns.
    $where = ' WHERE id=? AND revision=?';
    $params = [$id, $revision];
    $row = studio_query($db, 'SELECT source_path, draft_title, live_title FROM bukwosha_studio_tales'
        . $where, $params)->fetch();
    if (!$row) throw new StudioError('conflict', 409);

    if ($action === 'tales.delete') {
        if ($row['live_title'] !== null) throw new StudioError('conflict', 409);
        $stmt = studio_query($db, 'DELETE FROM bukwosha_studio_tales' . $where, $params);
    } else {
        if ($action === 'tales.save') {
            if (($row['source_path'] ?? '') !== $path) throw new StudioError('source', 409);
            $set = 'draft_title=?, draft_body=?';
            $values = [$title, $body];
        } elseif ($action === 'tales.publish') {
            studio_tale_check_source($row['source_path'] ?? '', $row['draft_title'], $sources);
            $set = 'live_title=draft_title, live_body=draft_body, published_at=?';
            $values = [$now];
        } elseif ($action === 'tales.unpublish') {
            if ($row['live_title'] === null) throw new StudioError('conflict', 409);
            $set = 'live_title=NULL, live_body=NULL, published_at=NULL';
            $values = [];
        } else {
            throw new StudioError('invalid', 400);
        }
        $stmt = studio_query($db, "UPDATE bukwosha_studio_tales SET $set, revision=revision+1, updated_at=?"
            . $where, [...$values, $now, ...$params]);
    }
    if ($stmt->rowCount() !== 1) throw new StudioError('conflict', 409);
    return $id;
}

function studio_tales_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    $action = $request['action'] ?? null;
    if ($action === 'tales.list') return ['items' => studio_tales_items($db)];
    if ($action === 'tales.get') {
        $id = $request['id'] ?? null;
        if (!is_int($id) || $id < 1) throw new StudioError('invalid', 400);
        $item = studio_tales_items($db, $id)[0] ?? null;
        if (!$item) throw new StudioError('conflict', 409);
        return ['item' => $item];
    }
    try {
        $id = studio_tales_change($db, $request);
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? 0) === 1062 || str_contains($e->getMessage(), 'UNIQUE constraint failed')) {
            throw new StudioError('conflict', 409);
        }
        throw $e;
    }
    $items = studio_tales_items($db);
    if ($action !== 'tales.delete') {
        $selected = studio_tales_items($db, $id)[0] ?? null;
        foreach ($items as $index => $item) {
            if ($item['id'] === $id && $selected) $items[$index] = $selected;
        }
    }
    return ['items' => $items, 'changedId' => $id];
}

// Guest endpoint. Explicit projections keep drafts and internal metadata private.
function studio_tales_public(?PDO $db, array $query): array
{
    if (!$query) {
        $items = [];
        if ($db) {
            $rows = $db->query('SELECT id, live_title FROM bukwosha_studio_tales
                WHERE source_path IS NULL AND live_title IS NOT NULL ORDER BY published_at DESC, id DESC');
            foreach ($rows as $row) {
                $items[] = ['id' => (int) $row['id'], 'path' => '', 'title' => $row['live_title']];
            }
        }
        return ['items' => $items];
    }

    if (count($query) !== 1) throw new StudioError('invalid', 400);
    if (isset($query['path'])) {
        $value = studio_tale_path($query['path']);
        $where = 'source_path=?';
    } else {
        $value = $query['id'] ?? null;
        if (!is_string($value) || !preg_match('/^[1-9][0-9]{0,14}$/D', $value)) throw new StudioError('invalid', 400);
        $where = 'source_path IS NULL AND id=?';
    }
    if (!$db) return ['item' => null];
    $row = studio_query($db, 'SELECT id, source_path, live_title, live_body FROM bukwosha_studio_tales
        WHERE live_title IS NOT NULL AND ' . $where, [$value])->fetch();
    return ['item' => $row ? [
        'id' => (int) $row['id'], 'path' => $row['source_path'] ?? '',
        'title' => $row['live_title'], 'body' => $row['live_body'],
    ] : null];
}
