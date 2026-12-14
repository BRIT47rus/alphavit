<?php
/**
 * Polling комнаты: GET code, player, secret, since, wait.
 *
 * Long-poll: если изменений нет, держим запрос до `wait` мс (макс. 3000),
 * проверяя файл каждые ~120 мс. Новый штрих приходит почти сразу, а
 * запросов мало — важно для shared-хостинга. `wait=0` — мгновенный ответ
 * (режим совместимости, если long-poll на хостинге режут).
 */
declare(strict_types=1);

require __DIR__ . '/lib.php';

rs_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    rs_json(405, ['ok' => false, 'error' => 'method']);
}

$code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($_GET['code'] ?? '')) ?? '');
$playerId = (string)($_GET['player'] ?? '');
$secret = (string)($_GET['secret'] ?? '');
$since = max(0, (int)($_GET['since'] ?? 0));
$wait = min(3000, max(0, (int)($_GET['wait'] ?? 0)));

if (!rs_valid_code($code) || $playerId === '' || $secret === '') {
    rs_json(400, ['ok' => false, 'error' => 'bad_request']);
}

// Long-poll не должен упираться в лимит выполнения.
@set_time_limit(20);

$started = microtime(true);
$budget = $wait / 1000;
$touched = false;
$viewer = null;
$room = null;

while (true) {
    $room = rs_room_read($code);
    if ($room === null) {
        rs_json(404, ['ok' => false, 'error' => 'not_found']);
    }

    $viewer = rs_player_find($room, $playerId, $secret);
    if ($viewer === null) {
        rs_json(403, ['ok' => false, 'error' => 'forbidden']);
    }

    // Отмечаем присутствие, но не чаще раза в 3 с: иначе каждый poll
    // переписывал бы весь JSON комнаты (а он растёт с рисунком).
    if (!$touched && (rs_now() - (int)$viewer['lastSeen']) >= 3) {
        rs_room_mutate($code, static function (array &$r) use ($playerId): bool {
            rs_touch($r, $playerId);
            return true;
        });
        $touched = true;
        continue; // перечитать после записи
    }
    $touched = true;

    // Раунд мог закончиться по таймеру, пока никто не рисовал.
    if (rs_round_tick_needed($room)) {
        $room = rs_room_mutate($code, static function (array &$r): array {
            rs_round_tick($r);
            return $r;
        });
        if (!is_array($room)) {
            rs_json(404, ['ok' => false, 'error' => 'not_found']);
        }
        $viewer = rs_player_find($room, $playerId, $secret);
        if ($viewer === null) {
            rs_json(403, ['ok' => false, 'error' => 'forbidden']);
        }
    }

    $lastEventId = (int)($room['lastEventId'] ?? 0);
    $minEventId = (int)($room['events'][0]['id'] ?? 0);
    $needsFull = $since === 0 || ($since + 1 < $minEventId);
    $hasNews = $lastEventId > $since;

    if ($hasNews || $needsFull || $budget <= 0) {
        break;
    }

    if ((microtime(true) - $started) >= $budget) {
        break;
    }

    usleep(120000);
}

rs_json(200, rs_view($room, $viewer, $since));

/** Быстрая проверка «пора завершать раунд по таймеру» без записи. */
function rs_round_tick_needed(array $room): bool
{
    if (rs_is_prompt($room)) {
        return rs_prompt_needs_tick($room);
    }
    if (($room['phase'] ?? '') !== 'playing' || ($room['round'] ?? null) === null) {
        return false;
    }
    return rs_now_ms() >= (int)$room['round']['deadline'];
}
