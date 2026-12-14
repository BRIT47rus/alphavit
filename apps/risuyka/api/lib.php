<?php
/**
 * «Рисуй-ка» — совместные игры друзей. Общая библиотека API.
 *
 * Хранилище — JSON-файлы в api/data/rooms/<КОД>.json, атомарность через
 * flock. MySQL не нужен: на хостинге достаточно PHP (shared Apache),
 * импортировать схему владельцу не придётся.
 *
 * Модель комнаты:
 *  - code      — секрет ссылки (10 символов ≈ 50 бит): кто не знает код,
 *                в комнату не попадёт;
 *  - players[] — до 4 человек, у каждого secret (только у него), цвет, счёт;
 *  - strokes{} — общий холст (sid → штрих);
 *  - chat[]    — последние сообщения;
 *  - events[]  — журнал изменений (id, type, ...) для дельт polling'а;
 *  - version   — растёт на каждое изменение.
 */

declare(strict_types=1);

const RS_MAX_PLAYERS = 4;
const RS_ROOM_TTL = 6 * 3600;      // комната живёт 6 часов без активности
const RS_EVENT_KEEP = 400;         // сколько событий храним для дельт
const RS_CHAT_KEEP = 80;
const RS_MAX_POINTS = 40000;       // потолок точек в комнате
const RS_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RS_HEARTBEAT = 8;            // «в сети», если был ≤ 8 с назад (long-poll 3 с)
const RS_TEXT_MAX = 160;

/** PIN-код комнаты: 10 символов без похожих (0/O, 1/I). */
function rs_code(int $len = 10): string
{
    $out = '';
    $max = strlen(RS_CODE_ALPHABET) - 1;
    for ($i = 0; $i < $len; $i++) {
        $out .= RS_CODE_ALPHABET[random_int(0, $max)];
    }
    return $out;
}

/** Секрет игрока (не уходит другим). */
function rs_secret(): string
{
    return bin2hex(random_bytes(16));
}

function rs_data_dir(): string
{
    return __DIR__ . '/data/rooms';
}

function rs_room_path(string $code): string
{
    return rs_data_dir() . '/' . $code . '.json';
}

function rs_valid_code(string $code): bool
{
    return (bool)preg_match('/^[A-Z0-9]{6,16}$/', $code);
}

function rs_now(): int
{
    return time();
}

function rs_now_ms(): int
{
    return (int)floor(microtime(true) * 1000);
}

// ─── HTTP ───────────────────────────────────────────────────

/**
 * CORS: в бою игра и API на одном домене (game.bukwosha.ru/risuika/api),
 * поэтому CORS не нужен. Локально клиент живёт на Vite (localhost:3000),
 * а API — на php -S (localhost:8099): разрешаем только localhost.
 */
function rs_cors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type');
        http_response_code(204);
        exit;
    }
}

function rs_json(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

/** Тело POST: ожидаем JSON, но принимаем и form-encoded. */
function rs_input(): array
{
    $raw = file_get_contents('php://input') ?: '';
    $data = json_decode($raw, true);
    if (is_array($data)) {
        return $data;
    }
    return $_POST;
}

// ─── Хранилище ──────────────────────────────────────────────

/** Прочитать комнату (shared lock). null — комнаты нет. */
function rs_room_read(string $code): ?array
{
    if (!rs_valid_code($code)) {
        return null;
    }
    $path = rs_room_path($code);
    if (!is_file($path)) {
        return null;
    }
    $fp = @fopen($path, 'rb');
    if (!$fp) {
        return null;
    }
    if (!flock($fp, LOCK_SH)) {
        fclose($fp);
        return null;
    }
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    $room = json_decode((string)$raw, true);
    return is_array($room) ? $room : null;
}

/**
 * Изменить комнату под эксклюзивной блокировкой.
 * Мутатор получает массив по ссылке; вернуть можно что угодно (пробросим).
 * При $write = false файл не перезаписывается (нужно для long-poll).
 */
function rs_room_mutate(string $code, callable $mutator, bool $write = true): mixed
{
    if (!rs_valid_code($code)) {
        return null;
    }
    $path = rs_room_path($code);
    if (!is_file($path)) {
        return null;
    }

    $fp = @fopen($path, 'c+b');
    if (!$fp) {
        return null;
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return null;
    }

    $raw = stream_get_contents($fp);
    $room = json_decode((string)$raw, true);
    if (!is_array($room)) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return null;
    }

    $result = $mutator($room);
    $room['updatedAt'] = rs_now();

    if ($write) {
        $json = json_encode($room, JSON_UNESCAPED_UNICODE);
        if ($json !== false) {
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, $json);
            fflush($fp);
        }
    }

    flock($fp, LOCK_UN);
    fclose($fp);
    return $result;
}

/** Создать комнату. */
function rs_room_create(array $room): bool
{
    $path = rs_room_path($room['code']);
    $fp = @fopen($path, 'xb'); // x = только создать новую
    if (!$fp) {
        return false;
    }
    $json = json_encode($room, JSON_UNESCAPED_UNICODE);
    fwrite($fp, (string)$json);
    fflush($fp);
    fclose($fp);
    @chmod($path, 0664);
    return true;
}

/** Убрать заброшенные комнаты (не чаще раза в ~20 созданий). */
function rs_gc(): void
{
    $dir = rs_data_dir();
    $files = @glob($dir . '/*.json');
    if (!is_array($files)) {
        return;
    }
    $deadline = rs_now() - RS_ROOM_TTL;
    foreach ($files as $file) {
        $mtime = @filemtime($file);
        if ($mtime !== false && $mtime < $deadline) {
            @unlink($file);
        }
    }

    // Аватары живут не дольше своих комнат.
    $avatars = @glob(rs_avatar_dir() . '/*.*');
    if (is_array($avatars)) {
        foreach ($avatars as $file) {
            $mtime = @filemtime($file);
            if ($mtime !== false && $mtime < $deadline) {
                @unlink($file);
            }
        }
    }
}

// ─── Игроки ─────────────────────────────────────────────────

/** Палитра игроков (по порядку входа). */
const RS_COLORS = ['#4D96FF', '#FFA726', '#6BCB77', '#A66DD4'];

/** Аватарки по умолчанию — по порядку входа. */
const RS_AVATARS = ['🐱', '🐶', '🦊', '🐼'];

/** Каталог загруженных аватаров (файлы, не JSON). */
function rs_avatar_dir(): string
{
    return __DIR__ . '/data/avatars';
}

/** Аватар-эмодзи: без тегов/управляющих, ≤16 байт, не «img:». */
function rs_clean_avatar(string $avatar): string
{
    $avatar = strip_tags($avatar);
    $avatar = preg_replace('/[\x00-\x1F\x7F]+/u', '', $avatar) ?? '';
    $avatar = trim($avatar);
    if ($avatar === '' || str_starts_with($avatar, 'img:')) {
        return '';
    }
    if (strlen($avatar) > 16) {
        $avatar = mb_substr($avatar, 0, 2);
    }
    return $avatar;
}

/** Картинка-аватар: сохранить data URL в файл, вернуть 'img:<версия>'. */
function rs_save_avatar_image(string $code, string $playerId, string $dataUrl): string
{
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,#', $dataUrl, $match)) {
        return '';
    }
    $raw = base64_decode(substr($dataUrl, strlen($match[0])), true);
    if ($raw === false || strlen($raw) > 40000) {
        return '';
    }
    // Совсем крошечные/битые файлы не принимаем.
    if (strlen($raw) < 64) {
        return '';
    }

    $ext = $match[1] === 'png' ? 'png' : ($match[1] === 'webp' ? 'webp' : 'jpg');
    $dir = rs_avatar_dir();
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        return '';
    }
    // Старые версии (другое расширение) убираем.
    foreach (['jpg', 'png', 'webp'] as $oldExt) {
        @unlink($dir . '/' . $code . '-' . $playerId . '.' . $oldExt);
    }
    $file = $dir . '/' . $code . '-' . $playerId . '.' . $ext;
    if (@file_put_contents($file, $raw) === false) {
        return '';
    }
    @chmod($file, 0664);
    return 'img:' . rs_now_ms();
}

function rs_player_color(array $room): string
{
    $used = array_map(static fn(array $p): string => $p['color'], $room['players']);
    foreach (RS_COLORS as $color) {
        if (!in_array($color, $used, true)) {
            return $color;
        }
    }
    return RS_COLORS[count($room['players']) % count(RS_COLORS)];
}

/** Найти игрока по id и проверить секрет. */
function rs_player_find(array $room, string $playerId, string $secret): ?array
{
    foreach ($room['players'] as $player) {
        if ($player['id'] === $playerId && hash_equals((string)$player['secret'], $secret)) {
            return $player;
        }
    }
    return null;
}

/** Отметить присутствие (lastSeen). */
function rs_touch(array &$room, string $playerId): void
{
    $now = rs_now();
    foreach ($room['players'] as &$player) {
        if ($player['id'] === $playerId) {
            $player['lastSeen'] = $now;
            break;
        }
    }
    unset($player);
}

/** Публичный вид игрока — без секрета. */
function rs_public_player(array $player, string $hostId): array
{
    return [
        'id' => $player['id'],
        'name' => $player['name'],
        'color' => $player['color'],
        'avatar' => (string)($player['avatar'] ?? ''),
        'score' => (int)($player['score'] ?? 0),
        'connected' => (rs_now() - (int)$player['lastSeen']) <= RS_HEARTBEAT,
        'isHost' => $player['id'] === $hostId,
    ];
}

// ─── События ────────────────────────────────────────────────

/** Добавить событие в журнал комнаты. */
function rs_push_event(array &$room, array $event): void
{
    $room['lastEventId'] = (int)($room['lastEventId'] ?? 0) + 1;
    $event['id'] = $room['lastEventId'];
    $event['at'] = rs_now_ms();
    $room['events'][] = $event;
    if (count($room['events']) > RS_EVENT_KEEP) {
        $room['events'] = array_slice($room['events'], -RS_EVENT_KEEP);
    }
    $room['version'] = (int)$room['version'] + 1;
}

function rs_push_chat(array &$room, array $message): void
{
    $room['chat'][] = $message;
    if (count($room['chat']) > RS_CHAT_KEEP) {
        $room['chat'] = array_slice($room['chat'], -RS_CHAT_KEEP);
    }
}

// ─── Текст ──────────────────────────────────────────────────

/** Имя игрока: без тегов и управляющих символов, 1–14 знаков. */
function rs_clean_name(string $name): string
{
    $name = strip_tags($name);
    $name = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $name) ?? '';
    $name = trim(preg_replace('/\s+/u', ' ', $name) ?? '');
    if (mb_strlen($name) > 14) {
        $name = mb_substr($name, 0, 14);
    }
    return $name;
}

/**
 * Текст чата: одна строка, без ссылок (детская безопасность),
 * длина ≤ RS_TEXT_MAX, HTML-теги срезаны.
 */
function rs_clean_text(string $text): string
{
    $text = strip_tags($text);
    $text = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $text) ?? '';
    $text = preg_replace('/\s+/u', ' ', $text) ?? '';
    // Убираем ссылки и «собачьи» адреса — в детском чате им не место.
    $text = preg_replace('#(https?://|www\.)\S+#iu', '…', $text) ?? '';
    $text = preg_replace('/\S+@\S+\.\S+/u', '…', $text) ?? '';
    $text = trim($text);
    if (mb_strlen($text) > RS_TEXT_MAX) {
        $text = mb_substr($text, 0, RS_TEXT_MAX);
        $text = rtrim($text);
    }
    return $text;
}

/** Нормализация для сравнения догадок: регистр, ё→е, без знаков. */
function rs_normalize(string $text): string
{
    $text = mb_strtolower(trim($text));
    $text = str_replace('ё', 'е', $text);
    $text = preg_replace('/[^\p{L}\p{N}]+/u', '', $text) ?? '';
    return $text;
}

/** Маска слова для тех, кто угадывает: «к_т». */
function rs_mask(string $word): string
{
    $result = '';
    $len = mb_strlen($word);
    for ($i = 0; $i < $len; $i++) {
        $ch = mb_substr($word, $i, 1);
        $result .= ($ch === ' ') ? '  ' : '_';
    }
    return $result;
}

// ─── Раунды «Крокодила» ─────────────────────────────────────

require_once __DIR__ . '/words.php';
require_once __DIR__ . '/prompt.php';

const RS_ROUND_SECONDS = 90;

/** Начать раунд. $drawerId = null → следующий по кругу. */
function rs_round_start(array &$room, ?string $drawerId = null): void
{
    $players = $room['players'];
    if ($players === []) {
        return;
    }

    if ($drawerId === null) {
        $current = $room['round']['drawer'] ?? null;
        $index = 0;
        if ($current !== null) {
            foreach ($players as $i => $player) {
                if ($player['id'] === $current) {
                    $index = ($i + 1) % count($players);
                    break;
                }
            }
        }
        $drawerId = $players[$index]['id'];
    }

    $word = rs_pick_word($room['usedWords'] ?? []);
    $room['usedWords'][] = $word;
    if (count($room['usedWords']) > 40) {
        $room['usedWords'] = array_slice($room['usedWords'], -40);
    }

    $room['roundNo'] = (int)($room['roundNo'] ?? 0) + 1;
    $nowMs = rs_now_ms();
    $room['round'] = [
        'no' => $room['roundNo'],
        'drawer' => $drawerId,
        'word' => $word,
        'startedAt' => $nowMs,
        'deadline' => $nowMs + RS_ROUND_SECONDS * 1000,
        'result' => null,
        'guesser' => null,
    ];
    $room['phase'] = 'playing';
    $room['strokes'] = [];
    $room['lastClearAt'] = $nowMs;

    rs_push_event($room, [
        'type' => 'round',
        'no' => $room['roundNo'],
        'drawer' => $drawerId,
        'mask' => rs_mask($word),
        'letters' => mb_strlen($word),
        'deadline' => $room['round']['deadline'],
    ]);
}

/** Завершить раунд: guessed | timeout | skipped. */
function rs_round_end(array &$room, string $result, ?string $guesserId = null): void
{
    if (($room['round'] ?? null) === null || ($room['phase'] ?? '') !== 'playing') {
        return;
    }

    $round = &$room['round'];
    $round['result'] = $result;
    $round['guesser'] = $guesserId;

    if ($result === 'guessed' && $guesserId !== null) {
        foreach ($room['players'] as &$player) {
            if ($player['id'] === $guesserId) {
                $player['score'] = (int)$player['score'] + 2;
            }
            if ($player['id'] === $round['drawer']) {
                $player['score'] = (int)$player['score'] + 1;
            }
        }
        unset($player);
    }

    $room['phase'] = 'result';

    rs_push_event($room, [
        'type' => 'roundEnd',
        'result' => $result,
        'word' => (string)$round['word'],
        'drawer' => $round['drawer'],
        'guesser' => $guesserId,
        'scores' => array_map(
            static fn(array $p): array => ['id' => $p['id'], 'score' => (int)$p['score']],
            $room['players']
        ),
    ]);
    unset($round);
}

/** Проверить таймер раунда; если время вышло — завершить. */
function rs_round_tick(array &$room): bool
{
    if (rs_is_prompt($room)) {
        return rs_prompt_tick($room);
    }
    if (($room['phase'] ?? '') !== 'playing' || ($room['round'] ?? null) === null) {
        return false;
    }
    if (rs_now_ms() >= (int)$room['round']['deadline']) {
        rs_round_end($room, 'timeout');
        return true;
    }
    return false;
}

// ─── Ответ клиенту ──────────────────────────────────────────

/**
 * Собрать ответ polling'а для конкретного игрока.
 * $since = 0 → полная синхронизация (штрихи и чат).
 */
function rs_view(array $room, array $viewer, int $since): array
{
    $viewerId = $viewer['id'];
    $isDrawer = (($room['round']['drawer'] ?? null) === $viewerId);

    $events = [];
    $full = null;
    $minEventId = (int)($room['events'][0]['id'] ?? 0);

    if ($since === 0 || ($since + 1 < $minEventId)) {
        $full = [
            'strokes' => rs_visible_strokes($room, $viewer),
            'chat' => array_slice($room['chat'], -40),
        ];
        $events = [];
    } else {
        foreach ($room['events'] as $event) {
            if ((int)$event['id'] > $since) {
                $events[] = $event;
            }
        }
    }

    $players = array_map(
        static fn(array $p): array => rs_public_player($p, (string)$room['hostId']),
        $room['players']
    );

    $round = null;
    if (($room['round'] ?? null) !== null) {
        $r = $room['round'];
        $round = [
            'no' => (int)$r['no'],
            'drawer' => $r['drawer'],
            'mask' => rs_mask((string)$r['word']),
            'letters' => mb_strlen((string)$r['word']),
            'startedAt' => (int)$r['startedAt'],
            'deadline' => (int)$r['deadline'],
            'result' => $r['result'] ?? null,
            'guesser' => $r['guesser'] ?? null,
            // Слово видит только рисующий; после раунда — все.
            'word' => ($isDrawer || $room['phase'] === 'result') ? (string)$r['word'] : null,
        ];
    }

    return [
        'ok' => true,
        'version' => (int)$room['version'],
        'lastEventId' => (int)($room['lastEventId'] ?? 0),
        'mode' => (string)$room['mode'],
        'phase' => (string)$room['phase'],
        'locked' => (bool)$room['locked'],
        'hostId' => (string)$room['hostId'],
        'roundNo' => (int)$room['roundNo'],
        'round' => $round,
        'players' => $players,
        'you' => rs_public_player($viewer, (string)$room['hostId']),
        'serverNow' => rs_now_ms(),
        'roundSeconds' => RS_ROUND_SECONDS,
        'maxPlayers' => RS_MAX_PLAYERS,
        'events' => $events,
        'full' => $full,
        'prompt' => rs_prompt_view($room),
        'gallery' => rs_gallery($room),
    ];
}
