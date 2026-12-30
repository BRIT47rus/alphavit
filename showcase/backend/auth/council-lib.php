<?php
declare(strict_types=1);

const COUNCIL_TOPICS = ['reading', 'letters', 'attention'];

final class CouncilError extends RuntimeException {}

function council_query(PDO $db, string $sql, array $params = []): PDOStatement
{
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function council_slots(array $params): string
{
    return implode(',', array_fill(0, count($params), '?'));
}

// Only explicitly configured, existing local accounts can open the moderation queue.
function council_moderators(PDO $db, array $config): array
{
    $ids = $config['council_moderator_ids'] ?? null;
    if (!is_array($ids)) return [];
    $ids = array_values(array_filter($ids, static fn($id) => is_int($id) && $id > 0));
    if (!$ids) return [];
    return array_map('intval', council_query($db,
        'SELECT id FROM bukwosha_auth_users WHERE id IN (' . council_slots($ids) . ')', $ids
    )->fetchAll(PDO::FETCH_COLUMN));
}

function council_text(mixed $raw): string
{
    if (!is_string($raw) || !preg_match('//u', $raw) || preg_match('/[\p{Cf}\p{Co}\p{Cs}]/u', $raw)) {
        throw new CouncilError('text', 400);
    }
    $text = trim(preg_replace('/\s+/u', ' ', $raw));
    $len = preg_match_all('/./us', $text);
    if ($len < 10 || $len > 500 || !preg_match('/\p{L}/u', $text) || preg_match('/\p{Cc}/u', $text)) {
        throw new CouncilError('text', 400);
    }
    // A conservative first pass. A human must still review every message, including names.
    if (preg_match('~[<>@＠/\\\\]|https?:|www\.|[\p{L}\d-][.。．][\p{L}]{2,24}\b~iu', $text)
        || preg_match('~[\p{L}\d]\s*[.。．]\s*(?:ru|рф|ру|com|net|org|me|io|su|by|kz|онлайн)\b~iu', $text)
        || preg_match('~(?:\p{N}[\s().+\x{2010}-\x{2015}-]*){7}~u', $text)
        || preg_match('~\b(?:телеграм\p{L}*|telegram|вайбер|viber|whats[аa]pp|ватсап\p{L}*|вотсап\p{L}*|vk|вк|вконтакте|инстаграм\p{L}*|instagram|e-?mail|личк[уыае])\b~iu', $text)
        || preg_match('~\b(?:мой номер|номер телефона|звоните|пишите мне|моя почта|мой адрес|свяжитесь со мной)\b~iu', $text)) {
        throw new CouncilError('contact', 400);
    }
    return $text;
}

// No account IDs, dates, email, profile, or identifying names in the API.
function council_post(array $row, ?int $user): array
{
    return [
        'id' => 'p' . $row['id'],
        'parent' => $row['question_id'] !== null ? 'p' . $row['question_id']
            : ($row['editorial_reply'] ? $row['topic'] : null),
        'topic' => $row['topic'],
        'text' => $row['body'],
        'own' => $user === (int) $row['user_id'],
        'status' => $row['status'],
    ];
}

function council_unread(PDO $db, int $user): array
{
    $rows = council_query($db,
        "SELECT a.id FROM bukwosha_council_posts q JOIN bukwosha_council_posts a ON a.question_id = q.id
         WHERE q.user_id = ? AND a.user_id <> ? AND q.status = 'approved'
           AND a.status = 'approved' AND a.read_at IS NULL ORDER BY a.approved_at DESC, a.id DESC",
        [$user, $user]);
    return array_map(static fn($id) => 'p' . $id, $rows->fetchAll(PDO::FETCH_COLUMN));
}

function council_view(PDO $db, ?int $user, array $moderators): array
{
    $moderator = in_array($user, $moderators, true);
    $unread = $user ? council_unread($db, $user) : [];
    $saved = $helped = $mine = $queue = [];
    if ($user) {
        foreach (council_query($db, 'SELECT target, kind FROM bukwosha_council_marks WHERE user_id = ?', [$user]) as $mark) {
            if ($mark['kind'] === 'save') $saved[] = $mark['target'];
            else $helped[] = $mark['target'];
        }
        foreach (council_query($db,
            "SELECT * FROM bukwosha_council_posts WHERE user_id = ? AND status IN ('pending','rejected') ORDER BY id DESC LIMIT 50",
            [$user]) as $row) {
            $mine[] = council_post($row, $user);
        }
        if ($moderator) {
            foreach (council_query($db,
                "SELECT * FROM bukwosha_council_posts WHERE status = 'pending' ORDER BY id LIMIT 50") as $row) {
                $queue[] = council_post($row, $user);
            }
        }
    }

    $posts = [];
    $latest = council_query($db,
        "SELECT * FROM bukwosha_council_posts WHERE status = 'approved' ORDER BY approved_at DESC, id DESC LIMIT 150");
    foreach ($latest as $row) $posts['p' . $row['id']] = council_post($row, $user);

    // Saved, unread and moderation items can outlive the public window. Include
    // their questions as context, always using the same approval predicate.
    $add = static function (array $keys) use ($db, $user, &$posts): void {
        $ids = [];
        foreach ($keys as $key) {
            if (is_string($key) && $key[0] === 'p' && !isset($posts[$key])) $ids[$key] = substr($key, 1);
        }
        foreach (array_chunk($ids, 300) as $batch) {
            $rows = council_query($db, "SELECT * FROM bukwosha_council_posts WHERE status = 'approved' AND id IN ("
                . council_slots($batch) . ')', $batch);
            foreach ($rows as $row) $posts['p' . $row['id']] = council_post($row, $user);
        }
    };
    $add(array_merge($unread, $saved));
    $add(array_column(array_merge($posts, $mine, $queue), 'parent'));
    $counts = [];
    foreach (array_chunk(array_merge(COUNCIL_TOPICS, array_keys($posts)), 300) as $batch) {
        $rows = council_query($db, "SELECT target, COUNT(*) AS n FROM bukwosha_council_marks
            WHERE kind = 'help' AND target IN (" . council_slots($batch) . ') GROUP BY target', $batch);
        foreach ($rows as $row) $counts[$row['target']] = (int) $row['n'];
    }
    return [
        'posts' => array_values($posts), 'counts' => (object) $counts, 'saved' => $saved,
        'helped' => $helped, 'unread' => $unread, 'mine' => $mine, 'moderator' => $moderator,
        'queue' => $queue, 'posting' => (bool) $moderators,
    ];
}

function council_post_id(mixed $id): string
{
    if (!is_string($id) || !preg_match('/^p[1-9]\d{0,18}$/D', $id)) throw new CouncilError('missing', 404);
    return substr($id, 1);
}

function council_target(PDO $db, mixed $target, bool $questionOnly = false): array
{
    if (in_array($target, COUNCIL_TOPICS, true)) return [null, $target];
    $row = council_query($db, "SELECT id, topic, question_id, editorial_reply FROM bukwosha_council_posts
        WHERE id = ? AND status = 'approved'", [council_post_id($target)])->fetch(PDO::FETCH_ASSOC);
    if (!$row || ($questionOnly && ($row['question_id'] !== null || $row['editorial_reply']))) {
        throw new CouncilError('missing', 404);
    }
    return [$row['id'], $row['topic']];
}

function council_submit(PDO $db, int $user, array $request): void
{
    $text = council_text($request['text'] ?? null);
    $answer = $request['action'] === 'answer';
    $questionId = null;
    if ($answer) {
        [$questionId, $topic] = council_target($db, $request['parent'] ?? null, true);
    } else {
        $topic = $request['topic'] ?? '';
        if (!in_array($topic, COUNCIL_TOPICS, true)) throw new CouncilError('topic', 400);
    }
    $editorial = (int) ($answer && $questionId === null);
    $now = time();
    $recent = council_query($db,
        'SELECT * FROM bukwosha_council_posts WHERE user_id = ? AND created_at > ?', [$user, $now - 86400]);
    $hour = 0;
    $last = 0;
    foreach ($recent as $row) {
        $last = max($last, (int) $row['created_at']);
        if ($row['created_at'] > $now - 3600) ++$hour;
        if ($row['topic'] === $topic && (string) $row['question_id'] === (string) $questionId
            && (int) $row['editorial_reply'] === $editorial
            && preg_match('~^' . preg_quote($text, '~') . '$~iuD', $row['body'])) {
            throw new CouncilError('duplicate', 409);
        }
    }
    if ($hour >= 5 || $now - $last < 30) throw new CouncilError('rate', 429);
    council_query($db, 'INSERT INTO bukwosha_council_posts
        (user_id, question_id, editorial_reply, topic, body, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [$user, $questionId, $editorial, $topic, $text, $now]);
}

function council_mark(PDO $db, int $user, array $request): void
{
    $target = $request['id'] ?? null;
    $action = $request['action'];
    [$postId] = council_target($db, $target);
    if (!is_bool($request['value'] ?? null)) throw new CouncilError('value', 400);
    $params = [$user, $target, $action];
    $where = ' FROM bukwosha_council_marks WHERE user_id = ? AND target = ? AND kind = ?';
    if (!$request['value']) {
        council_query($db, 'DELETE' . $where, $params);
    } elseif (!council_query($db, 'SELECT 1' . $where, $params)->fetchColumn()) {
        council_query($db, 'INSERT INTO bukwosha_council_marks (user_id, target, kind, post_id) VALUES (?, ?, ?, ?)',
            [$user, $target, $action, $postId]);
    }
}

function council_change(PDO $db, int $user, array $request, array $moderators): void
{
    switch ($request['action']) {
        case 'question':
        case 'answer':
            if (!$moderators) throw new CouncilError('posting_closed', 403);
            council_submit($db, $user, $request);
            break;
        case 'moderate':
            if (!in_array($user, $moderators, true)) throw new CouncilError('forbidden', 403);
            $status = $request['status'] ?? '';
            if (!in_array($status, ['approved','rejected'], true)) throw new CouncilError('status', 400);
            $id = council_post_id($request['id'] ?? null);
            $result = council_query($db, "UPDATE bukwosha_council_posts SET status = ?, approved_at = ?
                WHERE id = ? AND status = 'pending'", [$status, $status === 'approved' ? time() : null, $id]);
            if ($result->rowCount() !== 1) throw new CouncilError('conflict', 409);
            break;
        case 'save':
        case 'help':
            council_mark($db, $user, $request);
            break;
        case 'read':
            $ids = council_unread($db, $user);
            if (array_key_exists('id', $request)) {
                $id = 'p' . council_post_id($request['id']);
                $ids = in_array($id, $ids, true) ? [$id] : [];
            }
            foreach (array_chunk($ids, 300) as $batch) {
                council_query($db, 'UPDATE bukwosha_council_posts SET read_at = ? WHERE id IN (' .
                    council_slots($batch) . ')', [time(), ...array_map('council_post_id', $batch)]);
            }
            break;
        default:
            throw new CouncilError('action', 400);
    }
}

function council_dispatch(PDO $db, ?int $user, array $request, array $config): array
{
    $action = $request['action'] ?? null;
    if (!is_string($action)) throw new CouncilError('action', 400);
    if (!$user && $action !== 'load') throw new CouncilError('unauthorized', 401);
    if ($action === 'inbox') {
        $count = council_query($db, "SELECT COUNT(*) FROM bukwosha_council_marks WHERE user_id = ? AND kind = 'save'", [$user]);
        return ['unread' => council_unread($db, $user), 'savedCount' => (int) $count->fetchColumn()];
    }
    if ($action === 'load') return council_view($db, $user, council_moderators($db, $config));

    // Serialize writes from all browsers of one account before checking the
    // posting limits or changing a mark. Never trust a client-supplied user ID.
    $db->beginTransaction();
    try {
        $lock = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        if (!council_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id = ?' . $lock, [$user])->fetchColumn()) {
            throw new CouncilError('unauthorized', 401);
        }
        $moderators = council_moderators($db, $config);
        council_change($db, $user, $request, $moderators);
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
    return council_view($db, $user, $moderators);
}
