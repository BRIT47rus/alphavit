<?php
declare(strict_types=1);

// Only these website records may cross devices. No browser dump, game snapshot,
// answers to the age questionnaire, custom words, payment data, recordings or names.
const SITE_MAX_BYTES = 57344;

function site_story(mixed $path): bool
{
    return is_string($path) && strlen($path) <= 144
        && (bool) preg_match('~^/skazki/(?:[a-z0-9-]+/){1,5}$~D', $path);
}

// Only catalogue keys cross devices. Titles, cover URLs and the age quiz stay local.
function site_extra(string $key, mixed $value): bool
{
    if ($key === 'bukwosha_weekplan') return site_plan($value);
    if ($key === 'bukwosha_goal') return in_array($value, [2, 3, 5, 7], true);
    if (!is_array($value)) return false;
    if ($key === 'resume') {
        return count($value) === 2 && site_story($value['path'] ?? null)
            && is_int($value['index'] ?? null) && $value['index'] >= 0 && $value['index'] <= 9999;
    }
    if (!array_is_list($value) || count($value) > ($key === 'shelf' ? 350 : 64)) return false;
    foreach ($value as $item) {
        if ($key === 'shelf') {
            if ($item !== '/priklyucheniya/#rostok' && !site_story($item)) return false;
        } elseif (!is_string($item) || !preg_match('~^[a-z0-9-]{1,60}/?$~D', $item)) return false;
    }
    return count(array_unique($value)) === count($value);
}

function site_day(mixed $value): bool
{
    return is_string($value) && (bool) preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D', $value, $match)
        && checkdate((int) $match[2], (int) $match[3], (int) $match[1]);
}

function site_plan(mixed $plan): bool
{
    if (!is_array($plan) || count($plan) !== 3 || !site_day($plan['start'] ?? null)) return false;
    $days = $plan['days'] ?? null;
    $past = $plan['history'] ?? null;
    if (!is_array($days) || !array_is_list($days) || count($days) !== 7
        || !is_array($past) || !array_is_list($past) || count($past) > 60) return false;
    foreach ($days as $mark) if (!is_int($mark) || $mark < 0 || $mark > 3) return false;
    $previous = '';
    foreach ($past as $day) {
        if (!site_day($day) || $day >= $plan['start'] || $day <= $previous) return false;
        $previous = $day;
    }
    return true;
}

// Only the sequence of tasks and its bookmark, never the age quiz.
// Wire order matches lesson-route.js and is stable across releases.
function site_route(string $raw): bool
{
    $tuple = json_decode($raw, false, 3);
    if (!is_array($tuple) || count($tuple) !== 4) return false;
    foreach ($tuple as $item) if (!is_int($item)) return false;
    [$route, $step, $state, $solved] = $tuple;
    if ($route < 0 || $route > 8 || $state < 0 || $state > 2) return false;
    $total = $route < 4 ? 2 : 3;
    if ($step < 0 || $step >= $total || $solved < 0 || $solved >= (1 << $total)) return false;
    return ($state !== 0 || ($step === 0 && $solved === 0)) && json_encode($tuple) === $raw;
}

// Older tabs must never erase records introduced in later site versions.
function site_merge_legacy(array $request, array $current, int $format = 1): array
{
    foreach ($current as $key => $raw) {
        if (($format < 2 && preg_match('/^(?:petFav|shelf|resume|bukwosha_goal)(?:_[123])?$/D', $key))
            || ($format < 3 && preg_match('/^bukwosha_weekplan(?:_[123])?$/D', $key))
            || ($format < 4 && preg_match('/^bukwosha_route(?:_[123])?$/D', $key))) $request[$key] = $raw;
    }
    return $request;
}
function site_value(mixed $value): bool
{
    if (is_array($value)) {
        foreach ($value as $key => $child) {
            if (!is_int($key) && !preg_match('/^(?:[А-ЯЁ]|\d{4}-\d\d-\d\d|days|streak3|streak7|v|started|day|steps|play|read|bump|rounds|totalBumps|items|pending|lastDone|completedDays|stage|done|fence|magic|garden|part|pos|date|daily|results|dates|helped|night|found|page|flower|first|chudo-(?:kot|luna|dojd|babochka))$/uD', $key)) {
                return false;
            }
            if (!site_value($child)) return false;
        }
        return true;
    }
    if (is_string($value)) {
        return (bool) preg_match('/^(?:|[А-ЯЁ]|\d{4}-\d\d-\d\d|game|skazka|trener|letter|bowl|yarn|book|glasses|fish|flashlight|house|hint|solo|helped|mak|roza)$/uD', $value);
    }
    return $value === null || is_bool($value) || (is_int($value) && $value >= 0);
}

function site_encode(mixed $data): ?string
{
    if (!is_array($data)) return null;
    foreach ($data as $name => $raw) {
        if (!is_string($raw)) return null;
        if (preg_match('/^bukwosha_route(?:_[123])?$/D', (string) $name)) {
            if (!site_route($raw)) return null;
            continue;
        }
        if (preg_match('/^(petFav|shelf|resume|bukwosha_goal|bukwosha_weekplan)(?:_[123])?$/D', (string) $name, $match)) {
            if (!site_extra($match[1], json_decode($raw, true, 5))) return null;
            continue;
        }
        if (!preg_match('/^bukwosha_(treker|daily|tropa|adventure_v1)(?:_[123])?$/D', (string) $name, $match)) return null;
        $value = json_decode($raw, true, 12);
        if (!is_array($value) || !site_value($value)) return null;
        if ($match[1] === 'daily' && !is_array($value['days'] ?? null)) return null;
        if ($match[1] === 'treker') {
            foreach ($value as $letter => $day) {
                if (is_int($letter)) {
                    if (!is_string($day) || !preg_match('/^[А-ЯЁ]$/uD', $day)) return null;
                } elseif (!preg_match('/^[А-ЯЁ]$/uD', $letter) || ($day !== null && !is_string($day))) return null;
            }
        }
    }
    $json = json_encode((object) $data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    return strlen($json) <= SITE_MAX_BYTES ? $json : null;
}

function site_read(PDO $db, int $user): array
{
    $st = $db->prepare('SELECT revision, data_json FROM bukwosha_site_progress WHERE user_id = ?');
    $st->execute([$user]);
    $row = $st->fetch(PDO::FETCH_ASSOC);
    return $row ? [
        'revision' => (int) $row['revision'],
        'data' => json_decode($row['data_json'], false, 8, JSON_THROW_ON_ERROR),
    ] : ['revision' => 0, 'data' => new stdClass()];
}

// Compare and swap: stale tabs must never overwrite a newer family save.
function site_save(PDO $db, int $user, int $revision, string $json): bool
{
    if ($revision === 0) {
        try {
            return $db->prepare('INSERT INTO bukwosha_site_progress (user_id, revision, data_json) VALUES (?, 1, ?)')
                ->execute([$user, $json]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') return false;
            throw $e;
        }
    }
    $st = $db->prepare('UPDATE bukwosha_site_progress SET data_json = ?, revision = revision + 1 WHERE user_id = ? AND revision = ?');
    $st->execute([$json, $user, $revision]);
    return $st->rowCount() === 1;
}
