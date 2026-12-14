<?php
/**
 * Войти по ссылке: POST { code, name, playerId?, secret? }.
 *
 *  - playerId + secret совпали → это возврат того же игрока (обрыв связи,
 *    перезагрузка страницы) — место сохраняется;
 *  - иначе новый игрок, если есть места и комната не заперта;
 *  - без кода комнаты войти нельзя (код = ссылка).
 */
declare(strict_types=1);

require __DIR__ . '/lib.php';

rs_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    rs_json(405, ['ok' => false, 'error' => 'method']);
}

$input = rs_input();
$code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($input['code'] ?? '')) ?? '');
if (!rs_valid_code($code)) {
    rs_json(404, ['ok' => false, 'error' => 'not_found']);
}

$name = rs_clean_name((string)($input['name'] ?? ''));
if ($name === '') {
    $name = 'Друг';
}

$playerId = (string)($input['playerId'] ?? '');
$secret = (string)($input['secret'] ?? '');

$result = rs_room_mutate($code, static function (array &$room) use ($name, $playerId, $secret): array {
    // Возврат того же игрока.
    if ($playerId !== '' && $secret !== '') {
        $existing = rs_player_find($room, $playerId, $secret);
        if ($existing !== null) {
            rs_touch($room, $playerId);
            rs_push_event($room, ['type' => 'presence', 'player' => $playerId, 'connected' => true]);
            return ['status' => 'rejoin', 'player' => $existing];
        }
    }

    if (count($room['players']) >= RS_MAX_PLAYERS) {
        return ['status' => 'full'];
    }
    if (!empty($room['locked'])) {
        return ['status' => 'locked'];
    }

    $id = 'p' . bin2hex(random_bytes(6));
    $now = rs_now();
    $player = [
        'id' => $id,
        'secret' => rs_secret(),
        'name' => $name,
        'color' => rs_player_color($room),
        'avatar' => RS_AVATARS[count($room['players']) % count(RS_AVATARS)],
        'score' => 0,
        'joinedAt' => $now,
        'lastSeen' => $now,
    ];
    $room['players'][] = $player;
    rs_push_event($room, [
        'type' => 'join',
        'player' => $id,
        'name' => $player['name'],
        'color' => $player['color'],
    ]);

    return ['status' => 'joined', 'player' => $player];
});

if (!is_array($result)) {
    rs_json(404, ['ok' => false, 'error' => 'not_found']);
}

if ($result['status'] === 'full') {
    rs_json(409, ['ok' => false, 'error' => 'full', 'max' => RS_MAX_PLAYERS]);
}
if ($result['status'] === 'locked') {
    rs_json(403, ['ok' => false, 'error' => 'locked']);
}

/** @var array $player */
$player = $result['player'];
$room = rs_room_read($code) ?? [];

rs_json(200, [
    'ok' => true,
    'code' => $code,
    'mode' => $room['mode'] ?? 'draw',
    'you' => [
        'id' => $player['id'],
        'secret' => $player['secret'],
        'name' => $player['name'],
        'color' => $player['color'],
        'avatar' => (string)($player['avatar'] ?? ''),
        'isHost' => ($room['hostId'] ?? '') === $player['id'],
    ],
]);
