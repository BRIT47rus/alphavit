<?php
declare(strict_types=1);

// Only these website records may cross devices. No browser dump, game snapshot,
// answers to the age questionnaire, custom words, payment data, recordings or names.
const SITE_MAX_BYTES = 57344;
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
        if (!preg_match('/^bukwosha_(treker|daily|tropa|adventure_v1)(?:_[123])?$/D', (string) $name, $match)
            || !is_string($raw)) return null;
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
