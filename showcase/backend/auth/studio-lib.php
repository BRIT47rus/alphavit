<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-access.php';

const STUDIO_SECTIONS = ['home', 'parents', 'council'];
const STUDIO_TOPICS = ['reading', 'letters', 'attention'];
const STUDIO_AREAS = [
    'home','games','tales','print','parents','council','plan','report',
    'tracker','garden','daily','tools','cat','other',
];
const STUDIO_ACTIVITIES = ['view','play','read','print','plan','progress','save'];

final class StudioError extends RuntimeException {}

function studio_require_post(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') throw new StudioError('invalid', 405);
    // These routes belong only to the website, not the other allowed game origin.
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://bukwosha.ru') throw new StudioError('forbidden', 403);
    $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($type !== 'application/json') throw new StudioError('invalid', 415);
}

function studio_request(int $max): array
{
    $body = file_get_contents('php://input', false, null, 0, $max + 1);
    if ($body === false || strlen($body) > $max) throw new StudioError('invalid', 413);
    $value = json_decode($body, true, 4);
    // One extra level for the objects in config.events. Other actions keep the
    // original depth limit, including user-facing endpoints sharing this parser.
    if (json_last_error() === JSON_ERROR_DEPTH) {
        $value = json_decode($body, true, 5);
        if (($value['action'] ?? null) !== 'theatre.publish') throw new StudioError('invalid', 400);
    }
    if (!is_array($value)) throw new StudioError('invalid', 400);
    if (($value['action'] ?? null) === 'theatre.publish') {
        require_once __DIR__ . '/theatre-lib.php';
        // Preserve the difference between [] and {} in calendar and catalogue lists.
        return theatre_decode($body);
    }
    return $value;
}

function studio_query(PDO $db, string $sql, array $params = []): PDOStatement
{
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function studio_cleanup(PDO $db, int $now): void
{
    studio_query($db, 'DELETE FROM bukwosha_studio_presence WHERE seen_at <= ?', [$now - 900]);
}

function studio_presence(PDO $db, ?int $user, array $request, array $config): void
{
    if (!studio_tracking($config)) return;
    $visitor = $request['visitor'] ?? null;
    $area = $request['area'] ?? null;
    $activity = $request['activity'] ?? null;
    if (count($request) !== 3 || !is_string($visitor) || !preg_match('/^[a-f0-9]{32}$/D', $visitor)
        || !in_array($area, STUDIO_AREAS, true) || !in_array($activity, STUDIO_ACTIVITIES, true)) {
        throw new StudioError('invalid', 400);
    }
    $now = time();
    studio_cleanup($db, $now);
    $update = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
        ? ' ON DUPLICATE KEY UPDATE ' : ' ON CONFLICT(visitor_key) DO UPDATE SET ';
    // Replace one row per visitor. No URLs, IP addresses, free text or browser details.
    $values = [$user, $area, $activity, $now];
    studio_query($db, 'INSERT INTO bukwosha_studio_presence (visitor_key,user_id,area,activity,seen_at)
        VALUES (?,?,?,?,?)' . $update . 'user_id=?, area=?, activity=?, seen_at=?',
        [hash('sha256', $visitor), ...$values, ...$values]);
}

function studio_overview(PDO $db, int $user, array $config): array
{
    $now = time();
    $tracking = studio_tracking($config);
    $online = [];
    $total = $members = 0;
    studio_cleanup($db, $now);
    if ($tracking) {
        // MySQL 8 and SQLite. One latest row per account, one per anonymous visitor.
        // Window totals are calculated before the display limit.
        $rows = studio_query($db, 'SELECT visitor_key, user_id, area, activity, seen_at,
            COUNT(*) OVER () AS n, COUNT(user_id) OVER () AS members
            FROM (SELECT visitor_key, user_id, area, activity, seen_at,
                ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY seen_at DESC, visitor_key) AS rn
                FROM bukwosha_studio_presence WHERE seen_at >= ?) AS recent
            WHERE user_id IS NULL OR rn=1 ORDER BY seen_at DESC, visitor_key LIMIT 100', [$now - 90]);
        foreach ($rows as $row) {
            $total = (int) $row['n'];
            $members = (int) $row['members'];
            $member = $row['user_id'] !== null;
            $online[] = [
                'label' => $member ? 'Семья №' . $row['user_id'] : 'Гость ' . strtoupper(substr($row['visitor_key'], 0, 4)),
                'member' => $member, 'familyId' => $member ? (int)$row['user_id'] : null,
                'area' => $row['area'], 'activity' => $row['activity'],
                'ago' => max(0, $now - (int) $row['seen_at']),
            ];
        }
    }
    $moscow = (new DateTimeImmutable('@' . $now))->setTimezone(new DateTimeZone('Europe/Moscow'));
    $midnight = $moscow->setTime(0, 0)->getTimestamp();
    $created = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
        ? 'UNIX_TIMESTAMP(created_at)' : "CAST(strftime('%s',created_at) AS INTEGER)";
    $stats = studio_query($db, "SELECT COUNT(*) AS n, SUM(CASE WHEN $created >= ? THEN 1 ELSE 0 END) AS today
        FROM bukwosha_auth_users", [$midnight])->fetch();
    try {
        $pending = (int) $db->query("SELECT COUNT(*) FROM bukwosha_council_posts WHERE status='pending'")->fetchColumn();
    } catch (PDOException $e) {
        // A site can run the editor before installing the optional council migration.
        if ($e->getCode() !== '42S02' && !str_contains($e->getMessage(), 'no such table')) throw $e;
        $pending = null;
    }
    $moderators = $config['council_moderator_ids'] ?? [];
    return [
        'tracking' => $tracking, 'online' => $online, 'total' => $total,
        'guests' => $total - $members, 'members' => $members, 'accounts' => (int) $stats['n'],
        'registeredToday' => (int) $stats['today'], 'pending' => $pending,
        'moderator' => is_array($moderators) && in_array($user, $moderators, true),
    ];
}

function studio_text(mixed $value, int $min, int $max, bool $multiline = false): string
{
    if (!is_string($value) || !preg_match('//u', $value)) throw new StudioError('invalid', 400);
    $value = preg_replace('/^\s+|\s+$/u', '', str_replace("\r\n", "\n", $value));
    $len = preg_match_all('/./us', $value);
    $plain = $multiline ? str_replace(["\n","\t"], '', $value) : $value;
    if ($len < $min || $len > $max || preg_match('/[<>\p{Cc}]/u', $plain)) throw new StudioError('invalid', 400);
    return $value;
}

function studio_material(mixed $draft): array
{
    if (!is_array($draft)) throw new StudioError('invalid', 400);
    $slot = $draft['slot'] ?? null;
    if (!in_array($slot, [...STUDIO_SECTIONS, ...STUDIO_TOPICS], true)) throw new StudioError('invalid', 400);
    $title = studio_text($draft['title'] ?? null, 3, 110);
    $body = studio_text($draft['body'] ?? null, 5, 1500, true);
    $href = studio_text($draft['href'] ?? '', 0, 160);
    $cta = studio_text($draft['cta'] ?? '', 0, 55);
    if ($href !== '' || $cta !== '') {
        if (!preg_match('~^/(?:[a-z0-9-]+/)+(?:#[a-z0-9-]+)?$~D', $href)
            || preg_match('~^/(?:auth|payment|upravlenie|admin|account|api|js|css|img|fonts|audio|assets|cgi-bin|backend)/~D', $href)
            || preg_match_all('/./u', $cta) < 2) throw new StudioError('invalid', 400);
    }
    return compact('slot', 'title', 'body', 'href', 'cta');
}

function studio_items(PDO $db): array
{
    $items = [];
    foreach ($db->query('SELECT id, revision, draft_json, live_json, updated_at FROM bukwosha_studio_content
        ORDER BY updated_at DESC, id DESC') as $row) {
        $items[] = [
            'id' => (int) $row['id'], 'revision' => (int) $row['revision'],
            'draft' => json_decode($row['draft_json'], true, 4, JSON_THROW_ON_ERROR),
            'live' => $row['live_json'] === null ? null : json_decode($row['live_json'], true, 4, JSON_THROW_ON_ERROR),
            'updatedAt' => (int) $row['updated_at'],
        ];
    }
    return $items;
}

function studio_public(PDO $db, string $slot): array
{
    if (!in_array($slot, STUDIO_SECTIONS, true)) throw new StudioError('invalid', 400);
    $where = $slot === 'council' ? "live_slot IN (?, 'reading','letters','attention')" : 'live_slot=?';
    $items = [];
    foreach (studio_query($db, "SELECT live_json FROM bukwosha_studio_content WHERE $where AND live_json IS NOT NULL
        ORDER BY published_at DESC, id DESC LIMIT 9", [$slot]) as $row) {
        $items[] = studio_material(json_decode($row['live_json'], true, 4, JSON_THROW_ON_ERROR));
    }
    return $items;
}

function studio_position(PDO $db, string $slot, int $id): int
{
    if (in_array($slot, STUDIO_TOPICS, true)) return 1;
    $used = studio_query($db, 'SELECT live_position FROM bukwosha_studio_content
        WHERE live_slot=? AND id<>?', [$slot, $id])->fetchAll(PDO::FETCH_COLUMN);
    $positions = array_diff(range(1,6), $used);
    if (!$positions) throw new StudioError('limit', 409);
    return reset($positions);
}

function studio_change(PDO $db, array $request): int
{
    $action = $request['action'];
    $id = $request['id'] ?? null;
    $revision = $request['revision'] ?? null;
    if (!is_int($id) || $id < 0 || !is_int($revision) || $revision < 0 || ($id === 0) !== ($revision === 0)
        || ($id === 0 && $action !== 'save')) throw new StudioError('invalid', 400);
    $now = time();
    if ($action === 'save') {
        $draft = studio_material($request['draft'] ?? null);
        $json = json_encode($draft, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        $fixed = in_array($draft['slot'], STUDIO_TOPICS, true) ? $draft['slot'] : null;
        if (!$id) {
            studio_query($db, 'INSERT INTO bukwosha_studio_content (revision, draft_json, fixed_slot, updated_at)
                VALUES (1, ?, ?, ?)', [$json, $fixed, $now]);
            return (int) $db->lastInsertId();
        }
    }

    $row = studio_query($db, 'SELECT draft_json, live_json, fixed_slot FROM bukwosha_studio_content
        WHERE id=? AND revision=?', [$id, $revision])->fetch();
    if (!$row) throw new StudioError('conflict', 409);

    // Each change is a single conditional statement. Publishing copies the saved
    // revision, never arbitrary content supplied in the publish request.
    $where = ' WHERE id=? AND revision=?';
    $params = [$id, $revision];
    if ($action === 'delete') {
        if ($row['live_json'] !== null) throw new StudioError('conflict', 409);
        $stmt = studio_query($db, 'DELETE FROM bukwosha_studio_content' . $where, $params);
    } else {
        if ($action === 'save') {
            if ($row['fixed_slot'] !== $fixed) throw new StudioError('slot', 409);
            $set = 'draft_json=?';
            $values = [$json];
        } elseif ($action === 'publish') {
            $draft = studio_material(json_decode($row['draft_json'], true, 4, JSON_THROW_ON_ERROR));
            $position = studio_position($db, $draft['slot'], $id);
            $set = 'live_json=draft_json, live_slot=?, live_position=?, published_at=?';
            $values = [$draft['slot'], $position, $now];
        } else {
            if ($row['live_json'] === null) throw new StudioError('conflict', 409);
            $set = 'live_json=NULL, live_slot=NULL, live_position=NULL, published_at=NULL';
            $values = [];
        }
        $stmt = studio_query($db, "UPDATE bukwosha_studio_content SET $set, revision=revision+1, updated_at=?" . $where,
            [...$values, $now, ...$params]);
    }
    if ($stmt->rowCount() !== 1) throw new StudioError('conflict', 409);
    return $id;
}

function studio_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    $action = $request['action'] ?? null;
    // Only these modules are reachable, after the same identity and role checks.
    $area = is_string($action) ? explode('.', $action, 2)[0] : '';
    if ($area === 'theatre') {
        require_once __DIR__ . '/theatre-lib.php';
        return theatre_admin($db, $user, $request, $config);
    }
    if ($area === 'summary') {
        require_once __DIR__ . '/studio-summary.php';
        return studio_summary_dispatch($db, $user, $request, $config);
    }
    if ($area === 'stats') {
        require_once __DIR__ . '/studio-stats.php';
        return studio_stats_dispatch($db, $user, $request, $config);
    }
    if ($action === 'passes.detail') {
        require_once __DIR__ . '/studio-families.php';
        return studio_families_dispatch($db, $user, $request, $config);
    }
    if ($area === 'promos') {
        require_once __DIR__ . '/studio-promos.php';
        return studio_promos_dispatch($db, $user, $request, $config);
    }
    if ($area === 'passes') {
        require_once __DIR__ . '/studio-passes.php';
        return studio_passes_dispatch($db, $user, $request, $config);
    }
    if ($area === 'tales') {
        require_once __DIR__ . '/studio-tales.php';
        return studio_tales_dispatch($db, $user, $request, $config);
    }
    if ($area === 'notices') {
        if (str_starts_with($action, 'notices.letters.')) {
            require_once __DIR__ . '/studio-letters.php';
            return studio_letters_dispatch($db, $request);
        }
        if (array_key_exists('targetId', $request)) throw new StudioError('invalid', 400);
        require_once __DIR__ . '/studio-notices.php';
        return studio_notices_dispatch($db, $user, $request, $config);
    }
    if ($action === 'overview') return studio_overview($db, $user, $config);
    if ($action === 'list') return ['items' => studio_items($db)];
    if (!in_array($action, ['save','publish','unpublish','delete'], true)) throw new StudioError('invalid', 400);
    try {
        $id = studio_change($db, $request);
    } catch (PDOException $e) {
        // A concurrent editor may have claimed the topic or the last available place.
        if (($e->errorInfo[1] ?? 0) === 1062 || str_contains($e->getMessage(), 'UNIQUE constraint failed')) {
            throw new StudioError($action === 'save' ? 'slot' : 'conflict', 409);
        }
        throw $e;
    }
    return ['items' => studio_items($db), 'changedId' => $id];
}
