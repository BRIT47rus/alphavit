<?php
/**
 * Создать комнату: POST { name, mode: "draw" | "croc" }.
 * Возвращает код-ссылку и ключи создателя (playerId + secret).
 */
declare(strict_types=1);

require __DIR__ . '/lib.php';

rs_cors();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    rs_json(405, ['ok' => false, 'error' => 'method']);
}

$input = rs_input();
$mode = match ($input['mode'] ?? '') {
    'croc' => 'croc',
    'prompt' => 'prompt',
    default => 'draw',
};
$name = rs_clean_name((string)($input['name'] ?? ''));
if ($name === '') {
    $name = 'Котёнок';
}

if (!is_dir(rs_data_dir()) && !@mkdir(rs_data_dir(), 0775, true) && !is_dir(rs_data_dir())) {
    rs_json(500, ['ok' => false, 'error' => 'storage']);
}

// Код подбираем без коллизий.
$code = '';
for ($attempt = 0; $attempt < 12; $attempt++) {
    $candidate = rs_code();
    if (!is_file(rs_room_path($candidate))) {
        $code = $candidate;
        break;
    }
}
if ($code === '') {
    rs_json(503, ['ok' => false, 'error' => 'busy']);
}

$playerId = 'p' . bin2hex(random_bytes(6));
$secret = rs_secret();
$now = rs_now();

$room = [
    'code' => $code,
    'createdAt' => $now,
    'updatedAt' => $now,
    'mode' => $mode,
    'hostId' => $playerId,
    'locked' => false,
    'phase' => 'lobby',       // lobby | playing | result
    'roundNo' => 0,
    'round' => null,
    'usedWords' => [],
    'timer' => RS_PROMPT_DEFAULT,
    'prompt' => null,
    'finished' => [],
    'timer' => RS_PROMPT_DEFAULT,
    'prompt' => null,
    'finished' => [],
    'players' => [[
        'id' => $playerId,
        'secret' => $secret,
        'name' => $name,
        'color' => RS_COLORS[0],
        'avatar' => RS_AVATARS[0],
        'score' => 0,
        'joinedAt' => $now,
        'lastSeen' => $now,
    ]],
    'strokes' => [],
    'chat' => [],
    'events' => [],
    'lastEventId' => 0,
    'version' => 1,
];

if (!rs_room_create($room)) {
    rs_json(500, ['ok' => false, 'error' => 'storage']);
}

// Иногда подчищаем заброшенные комнаты.
if (random_int(1, 20) === 1) {
    rs_gc();
}

rs_json(200, [
    'ok' => true,
    'code' => $code,
    'mode' => $mode,
    'you' => [
        'id' => $playerId,
        'secret' => $secret,
        'name' => $name,
        'color' => RS_COLORS[0],
        'avatar' => RS_AVATARS[0],
        'isHost' => true,
    ],
]);
