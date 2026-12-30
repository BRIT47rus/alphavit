<?php
declare(strict_types=1);
require_once __DIR__ . '/studio-lib.php';

// Public, playable routes only. Never accept a title, a URL or a family ID.
const STUDIO_GAME_NAMES = [
    'study'=>'Алфавит', 'game'=>'Найди букву', 'missing-letter'=>'Буква потерялась',
    'spot-it'=>'Найди и покажи', 'draw-letter'=>'Нарисуй букву', 'coloring'=>'Раскраски',
    'dorozhka'=>'Тянем дорожку', 'parovozik-zvukov'=>'Паровозик звуков',
    'bubbles'=>'Шарики', 'match3'=>'Три в ряд', 'memory'=>'Мемори', 'trace-letter'=>'Рисовалка',
    'snake'=>'Змейка', 'mosaic'=>'Мозаика', 'risuika'=>'Рисуй-ка', 'laberint'=>'Лабиринты',
    'zaitsev-cubes'=>'Кубики Зайцева', 'letter-piano'=>'Пианино слогов', 'build-word'=>'Собери слово',
    'build-sentence'=>'Собери предложение', 'slovarnye-slova-beta'=>'Словарные слова',
    'rebus'=>'Ребусы', 'trainer'=>'Тренажёр', 'word-train'=>'Поезд слов',
    'typewriter'=>'Печатная машинка', 'skazki-po-slogam'=>'Сказки по слогам',
    'find-cats'=>'Найди котика', 'journey'=>'Путь Буквоши',
    'logopediya-parol-bukv'=>'Пароль из первых букв', 'logopediya-parol-slogi'=>'Пароль из слогов',
    'logopediya-volshebnaya-bukva'=>'Волшебная буква', 'logopediya-kruzhochki'=>'Логопедические кружочки',
    'logopediya-glasnye-soglasnye'=>'Гласные и согласные', 'logopediya-pervyj-zvuk'=>'Определи первый звук',
    'logopediya-tverdye-myagkie'=>'Твёрдый или мягкий?', 'logopediya-mozaika'=>'Волшебная мозаика',
    'logopediya-bukvy'=>'Тренажёр по буквам',
];

function studio_stats_date(int $now): DateTimeImmutable
{
    return (new DateTimeImmutable('@' . $now))->setTimezone(new DateTimeZone('Europe/Moscow'));
}

function studio_stats_cleanup(PDO $db, int $now): void
{
    studio_query($db, 'DELETE FROM bukwosha_studio_dedup WHERE expires_at<=?', [$now]);
    studio_query($db, 'DELETE FROM bukwosha_studio_daily WHERE counted_on<?',
        [studio_stats_date($now)->modify('-29 days')->format('Y-m-d')]);
}

// Allow only fixed catalogue categories. Neither saved counters nor the report
// can contain a search string, a route, an answer or a family identifier.
const STUDIO_STEPS = [
    'letters'=>'Буквы с котёнком', 'words'=>'Книжка с котёнком', 'join'=>'Дорожка к слогу МА',
    'garden'=>'Мак для Пуши', 'seed'=>'Пуша и маленькое семечко', 'fish'=>'Как рыбка искала маму',
];
const STUDIO_SEARCH_TOPICS = [
    'dino'=>'Динозавры', 'space'=>'Космос', 'animals'=>'Животные', 'auto'=>'Транспорт',
    'robots'=>'Роботы', 'unicorn'=>'Единороги', 'princess'=>'Принцессы', 'season'=>'Времена года',
    'holiday'=>'Праздники', 'sea'=>'Море', 'nature'=>'Природа', 'food'=>'Еда',
    'chess'=>'Шахматы', 'music'=>'Музыка', 'english'=>'Английский', 'math'=>'Математика',
    'logic'=>'Логика', 'crossword'=>'Кроссворды', 'tongue'=>'Скороговорки', 'sound'=>'Звуки',
    'syllable'=>'Слоги', 'letter'=>'Буквы', 'read'=>'Чтение', 'other'=>'Другие запросы',
];
const STUDIO_FORMATS = [
    'all'=>'', 'game'=>'Игры', 'book'=>'Сказки', 'paint'=>'Раскраски',
    'trace'=>'Прописи', 'print'=>'Материалы для печати', 'riddle'=>'Загадки',
];

function studio_learning_title(string $key): ?string
{
    if ($key === 'search:found') return '';
    [$type,$result,$code] = array_pad(explode(':', $key, 3), 3, '');
    if ($type === 'lesson' && in_array($result, ['done','left'], true)) return STUDIO_STEPS[$code] ?? null;
    if (!in_array($type, ['miss','partial'], true) || !isset(STUDIO_FORMATS[$result], STUDIO_SEARCH_TOPICS[$code])) return null;
    if ($result === 'all') return STUDIO_SEARCH_TOPICS[$code];
    return STUDIO_FORMATS[$result] . ($code === 'other' ? '' : ' · ' . STUDIO_SEARCH_TOPICS[$code]);
}

function studio_stats_add(PDO $db, string $day, string $key): void
{
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $add = 'INSERT INTO bukwosha_studio_daily (counted_on,counter,total) VALUES (?,?,1)'
        . ($mysql ? ' ON DUPLICATE KEY UPDATE ' : ' ON CONFLICT(counted_on,counter) DO UPDATE SET ')
        . 'total=total+1';
    studio_query($db, $add, [$day, $key]);
}

function studio_learning_record(PDO $db, array $request, int $now): void
{
    $key = $request['counter'] ?? null;
    if (count($request) !== 1 || !is_string($key) || studio_learning_title($key) === null) {
        throw new StudioError('invalid', 400);
    }
    try {
        studio_stats_cleanup($db, $now);
        studio_stats_add($db, studio_stats_date($now)->format('Y-m-d'), $key);
    } catch (PDOException $e) {
        if (!studio_stats_missing($e)) throw $e;
    }
}

// Called only after studio_presence validates the exact visitor, area and activity.
// A visit keeps the original guest/signed-in classification even after a login.
function studio_stats_record(PDO $db, int $now, string $visitor, bool $member, ?string $game): void
{
    $day = studio_stats_date($now)->format('Y-m-d');
    $visit = hash('sha256', $day . ':visit:' . $visitor);
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $claim = ($mysql ? 'INSERT IGNORE' : 'INSERT OR IGNORE')
        . ' INTO bukwosha_studio_dedup (token,expires_at) VALUES (?,?)';
    // Keep range deletes out of the counter transaction. Expired tokens cannot
    // suppress the next actual game click, even after a very quiet period.
    studio_stats_cleanup($db, $now);
    // Ordinary heartbeats need no counter writes or transaction. Only activity
    // can extend the visit, and no heartbeat can extend a game's click guard.
    if ($game === null) {
        $expires = studio_query($db, 'SELECT expires_at FROM bukwosha_studio_dedup WHERE token=?', [$visit])->fetchColumn();
        if ((int)$expires >= $now + 840) return;
    }
    $db->beginTransaction();
    try {
        if (studio_query($db, $claim, [$visit, $now + 900])->rowCount()) {
            studio_stats_add($db, $day, $member ? 'members' : 'guests');
        } else {
            studio_query($db, 'UPDATE bukwosha_studio_dedup SET expires_at=? WHERE token=? AND expires_at<?',
                [$now + 900, $visit, $now + 840]);
        }
        if ($game !== null) {
            $token = hash('sha256', 'game:' . $game . ':' . $visitor);
            if (studio_query($db, $claim, [$token, $now + 60])->rowCount()) {
                studio_stats_add($db, $day, $game);
            }
        }
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

function studio_stats_signal(PDO $db, ?int $user, array $request, array $config): void
{
    if (!studio_tracking($config)) return;
    $game = null;
    if (array_key_exists('game', $request)) {
        $game = $request['game'];
        if (!is_string($game) || !isset(STUDIO_GAME_NAMES[$game]) || ($request['activity'] ?? null) !== 'play') {
            throw new StudioError('invalid', 400);
        }
        unset($request['game']);
    }
    studio_presence($db, $user, $request, $config);
    try {
        $now = time();
        studio_stats_record($db, $now, $request['visitor'], $user !== null, $game);
        if ($user !== null && is_file(__DIR__ . '/studio-retention.php')) {
            require_once __DIR__ . '/studio-retention.php';
            studio_retention_visit($db, $user, $now);
        }
    } catch (PDOException $e) {
        // Optional migration. Live presence already succeeded, including on older installations.
        if (!studio_stats_missing($e)) error_log('[studio] daily counters unavailable');
    }
}

function studio_stats_missing(PDOException $e): bool
{
    return $e->getCode() === '42S02' || str_contains($e->getMessage(), 'no such table');
}

function studio_stats_dispatch(PDO $db, int $user, array $request, array $config): array
{
    if (!studio_admin($config, $user)
        || !studio_query($db, 'SELECT id FROM bukwosha_auth_users WHERE id=?', [$user])->fetchColumn()) {
        throw new StudioError('forbidden', 403);
    }
    $length = $request['days'] ?? null;
    if (($request['action'] ?? null) !== 'stats.daily' || count($request) !== 2 || !in_array($length, [7,30], true)) {
        throw new StudioError('invalid', 400);
    }
    $now = time();
    $today = studio_stats_date($now);
    $days = $games = [];
    for ($i = $length - 1; $i >= 0; $i--) {
        $date = $today->modify("-$i days")->format('Y-m-d');
        $days[$date] = ['date'=>$date, 'guests'=>0, 'members'=>0, 'opens'=>0];
    }
    $tracking = studio_tracking($config);
    try {
        studio_stats_cleanup($db, $now);
        if (!$tracking) return ['tracking'=>false];
        $rows = studio_query($db, 'SELECT counted_on,counter,total FROM bukwosha_studio_daily
            WHERE counted_on BETWEEN ? AND ?', [array_key_first($days), array_key_last($days)]);
    } catch (PDOException $e) {
        if (!studio_stats_missing($e)) throw $e;
        if (!$tracking) return ['tracking'=>false];
        throw new StudioError('stats_setup', 503);
    }
    $steps = $topics = [];
    $search = ['found'=>0, 'miss'=>0, 'partial'=>0];
    foreach ($rows as $row) {
        $date = $row['counted_on'];
        $key = $row['counter'];
        $count = (int) $row['total'];
        if ($key === 'guests' || $key === 'members') {
            $days[$date][$key] = $count;
        } elseif (isset(STUDIO_GAME_NAMES[$key])) {
            $days[$date]['opens'] += $count;
            $games[$key] ??= ['id'=>$key, 'title'=>STUDIO_GAME_NAMES[$key], 'opens'=>0];
            $games[$key]['opens'] += $count;
        } elseif ($key === 'search:found') {
            $search['found'] += $count;
        } elseif (($title = studio_learning_title($key)) !== null) {
            [$type,$result,$code] = explode(':', $key);
            if ($type === 'lesson') {
                $steps[$code] ??= ['title'=>$title, 'done'=>0, 'left'=>0];
                $steps[$code][$result] += $count;
            } else {
                $search[$type] += $count;
                $topics[$title] ??= ['title'=>$title, 'miss'=>0, 'partial'=>0];
                $topics[$title][$type] += $count;
            }
        }
    }
    usort($games, static fn($a, $b) => ($b['opens'] <=> $a['opens']) ?: strcmp($a['title'], $b['title']));
    usort($steps, static fn($a,$b) => ($b['left'] <=> $a['left']) ?: ($b['done'] <=> $a['done']));
    usort($topics, static fn($a,$b) => ($b['miss'] <=> $a['miss']) ?: ($b['partial'] <=> $a['partial']));
    $search['topics'] = $topics;
    return ['tracking'=>true, 'days'=>array_values($days), 'games'=>$games, 'steps'=>$steps, 'search'=>$search];
}
