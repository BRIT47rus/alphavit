<?php
/**
 * Режим «Общее задание»: всем выпадает одно слово, каждый рисует свой лист.
 *
 * Время задаёт хозяин (30 с … 10 мин). Раунд заканчивается, когда все
 * подключённые игроки нажали «Готово», либо когда время вышло. Потом
 * показывается галерея: рисунки всех участников рядом.
 */
declare(strict_types=1);

const RS_PROMPT_DEFAULT = 120;
const RS_PROMPT_MIN = 30;
const RS_PROMPT_MAX = 600;

function rs_is_prompt(array $room): bool
{
    return ($room['mode'] ?? '') === 'prompt';
}

function rs_clamp_timer(mixed $value): int
{
    return max(RS_PROMPT_MIN, min(RS_PROMPT_MAX, (int)$value));
}

/** Игроки, которые сейчас в сети (по heartbeat). */
function rs_connected_ids(array $room): array
{
    $now = rs_now();
    $ids = [];
    foreach ($room['players'] as $player) {
        if (($now - (int)$player['lastSeen']) <= RS_HEARTBEAT) {
            $ids[] = $player['id'];
        }
    }
    return $ids;
}

/** Начать новое общее задание. */
function rs_prompt_start(array &$room): void
{
    $word = rs_pick_word($room['usedWords'] ?? []);
    $room['usedWords'][] = $word;
    if (count($room['usedWords']) > 40) {
        $room['usedWords'] = array_slice($room['usedWords'], -40);
    }

    $room['roundNo'] = (int)($room['roundNo'] ?? 0) + 1;
    $timer = rs_clamp_timer($room['timer'] ?? RS_PROMPT_DEFAULT);
    $nowMs = rs_now_ms();
    $deadline = $nowMs + $timer * 1000;

    $room['prompt'] = [
        'no' => $room['roundNo'],
        'word' => $word,
        'startedAt' => $nowMs,
        'deadline' => $deadline,
        'result' => null,
    ];
    $room['finished'] = [];
    $room['phase'] = 'playing';
    $room['strokes'] = [];

    rs_push_event($room, ['type' => 'clear', 'player' => 'system']);
    rs_push_event($room, [
        'type' => 'prompt',
        'no' => $room['roundNo'],
        'word' => $word,
        'deadline' => $deadline,
        'timer' => $timer,
    ]);
}

/** Закрыть задание: all | timeout. */
function rs_prompt_end(array &$room, string $result): void
{
    if (($room['phase'] ?? '') !== 'playing' || !isset($room['prompt'])) {
        return;
    }
    $room['phase'] = 'result';
    $room['prompt']['result'] = $result;
    rs_push_event($room, [
        'type' => 'promptEnd',
        'result' => $result,
        'word' => (string)$room['prompt']['word'],
        'finished' => array_values($room['finished'] ?? []),
    ]);
}

/** Если все подключённые отметили «Готово» — задание закрыто. */
function rs_prompt_check(array &$room): void
{
    if (($room['phase'] ?? '') !== 'playing') {
        return;
    }
    $connected = rs_connected_ids($room);
    if ($connected === []) {
        return;
    }
    foreach ($connected as $id) {
        if (!in_array($id, $room['finished'] ?? [], true)) {
            return;
        }
    }
    rs_prompt_end($room, 'all');
}

/** Таймер задания: вызывается из полла под блокировкой файла. */
function rs_prompt_tick(array &$room): bool
{
    if (!rs_is_prompt($room) || ($room['phase'] ?? '') !== 'playing' || !isset($room['prompt'])) {
        return false;
    }
    if (rs_now_ms() >= (int)$room['prompt']['deadline']) {
        rs_prompt_end($room, 'timeout');
        return true;
    }
    return false;
}

/** Нужно ли пересчитать таймер (без записи). */
function rs_prompt_needs_tick(array $room): bool
{
    return rs_is_prompt($room)
        && ($room['phase'] ?? '') === 'playing'
        && isset($room['prompt'])
        && rs_now_ms() >= (int)$room['prompt']['deadline'];
}

/**
 * Штрихи, которые видит зритель. Во время задания — только свой лист,
 * чужие рисунки откроются в галерее после «Готово» или по таймеру.
 */
function rs_visible_strokes(array $room, array $viewer): array
{
    $all = array_values($room['strokes']);
    if (!rs_is_prompt($room) || ($room['phase'] ?? '') !== 'playing') {
        return $all;
    }
    return array_values(array_filter(
        $all,
        static fn(array $stroke): bool => $stroke['player'] === $viewer['id']
    ));
}

/** Состояние задания для клиента (слово видят все — это общая задача). */
function rs_prompt_view(array $room): ?array
{
    if (!rs_is_prompt($room)) {
        return null;
    }
    $prompt = $room['prompt'] ?? null;
    return [
        'no' => (int)($prompt['no'] ?? 0),
        'word' => (string)($prompt['word'] ?? ''),
        'deadline' => (int)($prompt['deadline'] ?? 0),
        'result' => $prompt['result'] ?? null,
        'timer' => (int)($room['timer'] ?? RS_PROMPT_DEFAULT),
        'finished' => array_values($room['finished'] ?? []),
    ];
}

/** Галерея: рисунки всех игроков, только после окончания задания. */
function rs_gallery(array $room): array
{
    if (!rs_is_prompt($room) || ($room['phase'] ?? '') !== 'result') {
        return [];
    }
    $items = [];
    foreach ($room['players'] as $player) {
        $strokes = [];
        foreach ($room['strokes'] as $stroke) {
            if ($stroke['player'] === $player['id']) {
                $strokes[] = [
                    'tool' => $stroke['tool'],
                    'color' => $stroke['color'],
                    'size' => $stroke['size'],
                    'points' => $stroke['points'],
                ];
            }
        }
        $items[] = ['player' => $player['id'], 'strokes' => $strokes];
    }
    return $items;
}
