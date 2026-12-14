<?php
/**
 * Действия в комнате: POST { code, player, secret, action, ... }.
 *
 *  stroke  — кусок общего холста (штрих, ластик);
 *  clear   — очистить холст (хозяин в «Рисовалке», рисующий в «Крокодиле»);
 *  chat    — сообщение; в «Крокодиле» одновременно догадка (проверяет сервер);
 *  start   — хозяин начинает игру;
 *  next    — хозяин запускает следующий раунд;
 *  lock    — хозяин запирает/отпирает комнату (новые по ссылке не войдут);
 *  leave   — выйти.
 */
declare(strict_types=1);

require __DIR__ . '/lib.php';

rs_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    rs_json(405, ['ok' => false, 'error' => 'method']);
}

$input = rs_input();
$code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($input['code'] ?? '')) ?? '');
$playerId = (string)($input['player'] ?? '');
$secret = (string)($input['secret'] ?? '');
$action = (string)($input['action'] ?? '');

if (!rs_valid_code($code) || $playerId === '' || $secret === '' || $action === '') {
    rs_json(400, ['ok' => false, 'error' => 'bad_request']);
}

$result = rs_room_mutate($code, static function (array &$room) use ($input, $playerId, $secret, $action, $code): array {
    $player = rs_player_find($room, $playerId, $secret);
    if ($player === null) {
        return ['status' => 'forbidden'];
    }
    rs_touch($room, $playerId);

    $isHost = $room['hostId'] === $playerId;
    $phase = (string)$room['phase'];
    $mode = (string)$room['mode'];
    $round = $room['round'];
    $isDrawer = ($round !== null) && ($round['drawer'] === $playerId);

    switch ($action) {
        case 'stroke': {
            if ($mode === 'croc' && !$isDrawer) {
                return ['status' => 'not_drawer'];
            }
            if ($mode === 'croc' && $phase !== 'playing') {
                return ['status' => 'not_playing'];
            }

            $sid = (string)($input['sid'] ?? '');
            if (!preg_match('/^[A-Za-z0-9_-]{1,24}$/', $sid)) {
                return ['status' => 'bad_stroke'];
            }
            $tool = ($input['tool'] ?? 'brush') === 'eraser' ? 'eraser' : 'brush';
            $color = (string)($input['color'] ?? '#3D2B1F');
            if (!preg_match('/^#[0-9A-Fa-f]{6}$/', $color)) {
                $color = '#3D2B1F';
            }
            $size = max(1.0, min(80.0, (float)($input['size'] ?? 8)));
            $points = $input['points'] ?? [];
            $done = !empty($input['done']);

            if (!is_array($points) || $points === []) {
                return ['status' => 'ok'];
            }

            // Считаем бюджет точек комнаты — холст не должен разбухать.
            $total = 0;
            foreach ($room['strokes'] as $stroke) {
                $total += count($stroke['points']);
            }
            if ($total >= RS_MAX_POINTS) {
                return ['status' => 'ok'];
            }

            $clean = [];
            foreach (array_slice($points, 0, 200) as $point) {
                if (!is_array($point) || count($point) < 2) {
                    continue;
                }
                $x = round((float)$point[0], 1);
                $y = round((float)$point[1], 1);
                $w = isset($point[2]) ? round(max(0.5, min(120.0, (float)$point[2])), 1) : null;
                $clean[] = $w === null ? [$x, $y] : [$x, $y, $w];
            }
            if ($clean === []) {
                return ['status' => 'ok'];
            }

            $isNew = !isset($room['strokes'][$sid]);
            if ($isNew) {
                $room['strokes'][$sid] = [
                    'sid' => $sid,
                    'player' => $playerId,
                    'tool' => $tool,
                    'color' => $color,
                    'size' => $size,
                    'points' => [],
                    'done' => false,
                ];
                // В «Рисовалке» кто-то начал рисовать — игра пошла.
                if ($mode === 'draw' && $phase === 'lobby') {
                    $room['phase'] = 'playing';
                }
            }

            $stroke = &$room['strokes'][$sid];
            foreach ($clean as $point) {
                $stroke['points'][] = $point;
            }
            $stroke['done'] = $done || $stroke['done'];
            unset($stroke);

            $event = [
                'type' => 'stroke',
                'sid' => $sid,
                'player' => $playerId,
                'points' => $clean,
                'done' => $done,
            ];
            if ($isNew) {
                $event['meta'] = [
                    'tool' => $tool,
                    'color' => $color,
                    'size' => $size,
                ];
            }
            rs_push_event($room, $event);
            return ['status' => 'ok'];
        }

        case 'clear': {
            if ($mode === 'draw' ? !$isHost : !$isDrawer) {
                return ['status' => 'forbidden'];
            }
            $room['strokes'] = [];
            rs_push_event($room, ['type' => 'clear', 'player' => $playerId]);
            return ['status' => 'ok'];
        }

        case 'chat': {
            $text = rs_clean_text((string)($input['text'] ?? ''));
            if ($text === '') {
                return ['status' => 'ok'];
            }
            // Антиспам: не чаще раза в 700 мс.
            $lastAt = (int)($room['lastChatAt'] ?? 0);
            $nowMs = rs_now_ms();
            if ($nowMs - $lastAt < 700) {
                return ['status' => 'ok'];
            }
            $room['lastChatAt'] = $nowMs;

            $kind = 'chat';
            $guessOk = false;

            if ($mode === 'croc' && $phase === 'playing' && $round !== null && !$isDrawer) {
                $kind = 'guess';
                if (rs_normalize($text) === rs_normalize((string)$round['word'])) {
                    $guessOk = true;
                }
            }

            $message = [
                'id' => 'c' . $nowMs . '-' . random_int(100, 999),
                'player' => $playerId,
                'name' => (string)$player['name'],
                'color' => (string)$player['color'],
                'text' => $text,
                'kind' => $kind,
                'at' => $nowMs,
            ];
            rs_push_chat($room, $message);
            rs_push_event($room, ['type' => 'chat', 'message' => $message]);

            if ($guessOk) {
                rs_round_end($room, 'guessed', $playerId);
            }
            return ['status' => 'ok'];
        }

        case 'start': {
            if (!$isHost) {
                return ['status' => 'forbidden'];
            }
            if ($mode === 'croc') {
                if ($phase === 'playing') {
                    return ['status' => 'ok'];
                }
                rs_round_start($room, null);
                return ['status' => 'ok'];
            }
            $room['phase'] = 'playing';
            rs_push_event($room, ['type' => 'start']);
            return ['status' => 'ok'];
        }

        case 'next': {
            if (!$isHost) {
                return ['status' => 'forbidden'];
            }
            if ($mode !== 'croc') {
                return ['status' => 'ok'];
            }
            rs_round_start($room, null);
            return ['status' => 'ok'];
        }

        case 'profile': {
            $nextName = rs_clean_name((string)($input['name'] ?? ''));
            if ($nextName === '') {
                $nextName = (string)$player['name'];
            }

            $avatar = (string)($player['avatar'] ?? '');
            $rawAvatar = (string)($input['avatar'] ?? '');
            if ($rawAvatar !== '') {
                if (str_starts_with($rawAvatar, 'data:image/')) {
                    $saved = rs_save_avatar_image($code, $playerId, $rawAvatar);
                    if ($saved !== '') {
                        $avatar = $saved;
                    }
                } else {
                    $emoji = rs_clean_avatar($rawAvatar);
                    if ($emoji !== '') {
                        $avatar = $emoji;
                    }
                }
            }

            foreach ($room['players'] as &$item) {
                if ($item['id'] === $playerId) {
                    $item['name'] = $nextName;
                    $item['avatar'] = $avatar;
                    break;
                }
            }
            unset($item);

            rs_push_event($room, [
                'type' => 'profile',
                'player' => $playerId,
                'name' => $nextName,
                'avatar' => $avatar,
            ]);
            return ['status' => 'ok'];
        }

        case 'lock': {            if (!$isHost) {
                return ['status' => 'forbidden'];
            }
            $room['locked'] = !empty($input['locked']);
            rs_push_event($room, ['type' => 'lock', 'locked' => $room['locked']]);
            return ['status' => 'ok'];
        }

        case 'leave': {
            $remaining = [];
            $wasHost = $room['hostId'] === $playerId;
            foreach ($room['players'] as $p) {
                if ($p['id'] !== $playerId) {
                    $remaining[] = $p;
                }
            }
            $room['players'] = $remaining;
            rs_push_event($room, ['type' => 'leave', 'player' => $playerId]);

            if ($wasHost && $remaining !== []) {
                $room['hostId'] = $remaining[0]['id'];
                rs_push_event($room, ['type' => 'host', 'player' => $room['hostId']]);
            }
            // Рисующий ушёл — раунд завершаем.
            if ($round !== null && $round['drawer'] === $playerId && $phase === 'playing') {
                rs_round_end($room, 'skipped');
            }
            return ['status' => 'ok'];
        }

        default:
            return ['status' => 'unknown_action'];
    }
}, true);

if (!is_array($result)) {
    rs_json(404, ['ok' => false, 'error' => 'not_found']);
}

$status = (string)$result['status'];
if ($status === 'forbidden') {
    rs_json(403, ['ok' => false, 'error' => 'forbidden']);
}

$room = rs_room_read($code) ?? [];
rs_json(200, [
    'ok' => true,
    'status' => $status,
    'version' => (int)($room['version'] ?? 0),
]);
