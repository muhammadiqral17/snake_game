<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

const DATA_DIR = __DIR__ . DIRECTORY_SEPARATOR . 'data';
const ACTIVE_FILE = DATA_DIR . DIRECTORY_SEPARATOR . 'active_users.json';
const SCORES_FILE = DATA_DIR . DIRECTORY_SEPARATOR . 'scores.json';
const USERS_FILE = DATA_DIR . DIRECTORY_SEPARATOR . 'users.json';
const SESSIONS_FILE = DATA_DIR . DIRECTORY_SEPARATOR . 'sessions.json';
const ROOMS_FILE = DATA_DIR . DIRECTORY_SEPARATOR . 'rooms.json';

const ACTIVE_TTL_SECONDS = 18;
const ARENA_TTL_SECONDS = 4;
const MAX_ROOM_PLAYERS = 15;
const MAX_LEADERBOARD_ENTRIES = 15;
const WORLD_RADIUS = 1500;
const TARGET_NORMAL_ORBS = 115;
const TARGET_XP_STARS = 3;
const VALID_COLORS = ['red', 'blue', 'yellow', 'green', 'black'];
const VALID_SHAPES = ['smooth', 'dragon', 'neon', 'diamond', 'bone'];

if (!is_dir(DATA_DIR)) {
    @mkdir(DATA_DIR, 0775, true);
}

function withLockedJson(string $filePath, callable $mutator)
{
    $fp = fopen($filePath, 'c+');
    if ($fp === false) {
        return null;
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return null;
    }

    $raw = stream_get_contents($fp);
    $data = json_decode($raw ?: '', true);
    if (!is_array($data)) {
        $data = [];
    }

    $result = $mutator($data);

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($data, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    return $result;
}

function cleanName(string $raw): string
{
    $trimmed = trim(preg_replace('/\s+/u', ' ', $raw) ?? '');
    if (function_exists('mb_substr')) {
        return mb_substr($trimmed, 0, 18, 'UTF-8');
    }
    return substr($trimmed, 0, 18);
}

function lowerStr(string $val): string
{
    return function_exists('mb_strtolower') ? mb_strtolower($val, 'UTF-8') : strtolower($val);
}

function cleanClientId(string $raw): string
{
    return preg_replace('/[^a-zA-Z0-9_-]/', '', substr($raw, 0, 48)) ?? '';
}

function cleanToken(string $raw): string
{
    return preg_replace('/[^a-f0-9]/', '', strtolower(substr($raw, 0, 64))) ?? '';
}

function cleanRoomCode(string $raw): string
{
    return strtoupper(preg_replace('/[^a-zA-Z0-9]/', '', substr(trim($raw), 0, 10)) ?? '');
}

function generateRoomCode(): string
{
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';
    for ($i = 0; $i < 6; $i++) {
        $code .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $code;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function sortScores(array &$scores): void
{
    usort($scores, static function (array $a, array $b): int {
        $scoreCmp = ($b['score'] ?? 0) <=> ($a['score'] ?? 0);
        if ($scoreCmp !== 0) {
            return $scoreCmp;
        }
        return ($a['updatedAt'] ?? 0) <=> ($b['updatedAt'] ?? 0);
    });
}

function sanitizeUserPublic(array $user): array
{
    return [
        'username' => (string)($user['username'] ?? ''),
        'bestScore' => (int)($user['bestScore'] ?? 0),
        'totalKills' => (int)($user['totalKills'] ?? 0),
        'totalGames' => (int)($user['totalGames'] ?? 0),
        'color' => (string)($user['color'] ?? 'green'),
        'shape' => (string)($user['shape'] ?? 'smooth'),
    ];
}

function getUserByToken(string $token): ?array
{
    if ($token === '') {
        return null;
    }
    $usernameKey = withLockedJson(SESSIONS_FILE, static function (array &$sessions) use ($token): ?string {
        if (!isset($sessions[$token]) || !is_array($sessions[$token])) {
            return null;
        }
        $sessions[$token]['lastSeen'] = time();
        return (string)($sessions[$token]['userKey'] ?? '');
    });

    if (!$usernameKey) {
        return null;
    }

    return withLockedJson(USERS_FILE, static function (array &$users) use ($usernameKey): ?array {
        if (!isset($users[$usernameKey]) || !is_array($users[$usernameKey])) {
            return null;
        }
        return sanitizeUserPublic($users[$usernameKey]);
    });
}

function createSessionForUser(string $userKey): string
{
    $token = bin2hex(random_bytes(24));
    $now = time();
    withLockedJson(SESSIONS_FILE, static function (array &$sessions) use ($token, $userKey, $now): bool {
        foreach ($sessions as $t => $info) {
            if (!is_array($info) || ($now - (int)($info['lastSeen'] ?? 0)) > 2592000) {
                unset($sessions[$t]);
            }
        }
        $sessions[$token] = [
            'userKey' => $userKey,
            'createdAt' => $now,
            'lastSeen' => $now,
        ];
        return true;
    });
    return $token;
}

function upsertLeaderboardScore(string $name, int $score, string $color): array
{
    $now = time();
    $res = withLockedJson(SCORES_FILE, static function (array &$scores) use ($name, $score, $color, $now): array {
        $nameLower = lowerStr($name);
        $foundIndex = null;

        foreach ($scores as $idx => $entry) {
            $entryName = (string)($entry['name'] ?? '');
            if (lowerStr($entryName) === $nameLower) {
                $foundIndex = $idx;
                break;
            }
        }

        if ($foundIndex !== null) {
            if ($score > (int)($scores[$foundIndex]['score'] ?? 0)) {
                $scores[$foundIndex]['score'] = $score;
                $scores[$foundIndex]['color'] = $color;
                $scores[$foundIndex]['name'] = $name;
                $scores[$foundIndex]['updatedAt'] = $now;
            }
        } else {
            $scores[] = [
                'name' => $name,
                'score' => $score,
                'color' => $color,
                'updatedAt' => $now,
            ];
        }

        sortScores($scores);
        $scores = array_slice($scores, 0, 50);
        return array_slice($scores, 0, MAX_LEADERBOARD_ENTRIES);
    });
    return $res ?? [];
}

function randomPointInArena(int $maxRadius): array
{
    $angle = (mt_rand(0, 628318) / 100000.0);
    $dist = sqrt(mt_rand(0, 10000) / 10000.0) * $maxRadius;
    return [
        (int)round(cos($angle) * $dist),
        (int)round(sin($angle) * $dist),
    ];
}

function ensureWorldInitialized(array &$world): bool
{
    $changed = false;
    if (!isset($world['version'])) {
        $world['version'] = 1;
        $changed = true;
    }
    if (!isset($world['nextOrbId'])) {
        $world['nextOrbId'] = 1;
        $changed = true;
    }
    if (!isset($world['orbs']) || !is_array($world['orbs'])) {
        $world['orbs'] = [];
        $changed = true;
    }

    $now = time();
    $normalCount = 0;
    $xpCount = 0;
    $kept = [];
    foreach ($world['orbs'] as $orb) {
        if (!is_array($orb)) {
            $changed = true;
            continue;
        }
        $type = $orb['v'] ?? 1;
        if ($type === 2 && isset($orb['t']) && ($now - (int)$orb['t']) > 35) {
            $changed = true;
            continue;
        }
        if ($type === 'xp') {
            $xpCount++;
        } elseif ($type === 1) {
            $normalCount++;
        }
        $kept[] = $orb;
    }
    $world['orbs'] = $kept;

    while ($normalCount < TARGET_NORMAL_ORBS) {
        [$ox, $oy] = randomPointInArena(WORLD_RADIUS - 70);
        $world['orbs'][] = [
            'id' => $world['nextOrbId']++,
            'x' => $ox,
            'y' => $oy,
            'v' => 1,
            'c' => mt_rand(0, 6),
        ];
        $normalCount++;
        $changed = true;
    }

    while ($xpCount < TARGET_XP_STARS) {
        [$ox, $oy] = randomPointInArena(WORLD_RADIUS - 140);
        $world['orbs'][] = [
            'id' => $world['nextOrbId']++,
            'x' => $ox,
            'y' => $oy,
            'v' => 'xp',
            'c' => 9,
        ];
        $xpCount++;
        $changed = true;
    }

    if ($changed) {
        $world['version'] = ((int)$world['version']) + 1;
    }
    return $changed;
}

function createRoomStruct(string $code, bool $isCustom, string $owner, array $settings = []): array
{
    $now = time();
    $world = ['version' => 1, 'nextOrbId' => 1, 'orbs' => []];
    ensureWorldInitialized($world);
    $cleanSettings = $isCustom
        ? [
            'bombs' => array_key_exists('bombs', $settings) ? (bool)$settings['bombs'] : true,
            'xp' => array_key_exists('xp', $settings) ? (bool)$settings['xp'] : true,
            'bots' => array_key_exists('bots', $settings) ? (bool)$settings['bots'] : true,
        ]
        : ['bombs' => true, 'xp' => true, 'bots' => true];
    return [
        'code' => $code,
        'isCustom' => $isCustom,
        'createdBy' => $owner,
        'createdAt' => $now,
        'lastActivity' => $now,
        'settings' => $cleanSettings,
        'world' => $world,
        'players' => [],
    ];
}

function getRoomSettings(array $room): array
{
    if (empty($room['isCustom'])) {
        return ['bombs' => true, 'xp' => true, 'bots' => true];
    }
    $s = is_array($room['settings'] ?? null) ? $room['settings'] : [];
    return [
        'bombs' => array_key_exists('bombs', $s) ? (bool)$s['bombs'] : true,
        'xp' => array_key_exists('xp', $s) ? (bool)$s['xp'] : true,
        'bots' => array_key_exists('bots', $s) ? (bool)$s['bots'] : true,
    ];
}

function pruneRooms(array &$rooms, int $now): void
{
    if (!isset($rooms['PUBLIC']) || !is_array($rooms['PUBLIC'])) {
        $rooms['PUBLIC'] = createRoomStruct('PUBLIC', false, 'system');
    }
    foreach ($rooms as $code => &$room) {
        if (!is_array($room)) {
            unset($rooms[$code]);
            continue;
        }
        if (!isset($room['players']) || !is_array($room['players'])) {
            $room['players'] = [];
        }
        foreach ($room['players'] as $pid => $pdata) {
            if (!is_array($pdata) || ($now - (int)($pdata['updatedAt'] ?? 0)) > ARENA_TTL_SECONDS) {
                unset($room['players'][$pid]);
            }
        }
        // Remove abandoned custom rooms after 1 hour with 0 players
        $lastAct = (int)($room['lastActivity'] ?? $room['createdAt'] ?? $now);
        if (!empty($room['isCustom']) && empty($room['players']) && ($now - $lastAct) > 3600) {
            unset($rooms[$code]);
        }
    }
    unset($room);
}

function removeClientFromAllRooms(string $clientId): void
{
    if ($clientId === '') {
        return;
    }
    withLockedJson(ROOMS_FILE, static function (array &$rooms) use ($clientId): bool {
        $now = time();
        pruneRooms($rooms, $now);
        foreach ($rooms as &$room) {
            unset($room['players'][$clientId]);
        }
        unset($room);
        return true;
    });
}

function updateHeartbeat(string $clientId, string $name): array
{
    $now = time();
    $res = withLockedJson(ACTIVE_FILE, static function (array &$users) use ($clientId, $name, $now): array {
        foreach ($users as $id => $info) {
            if (!is_array($info) || ($now - (int)($info['lastSeen'] ?? 0)) > ACTIVE_TTL_SECONDS) {
                unset($users[$id]);
            }
        }
        if ($clientId !== '') {
            $users[$clientId] = [
                'name' => $name !== '' ? $name : 'Tamu',
                'lastSeen' => $now,
            ];
        }
        $names = [];
        foreach ($users as $info) {
            $names[] = (string)($info['name'] ?? 'Tamu');
        }
        return [
            'count' => count($users),
            'names' => $names,
        ];
    });
    return $res ?? ['count' => 1, 'names' => []];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = $method === 'POST' ? readJsonBody() : [];
$action = (string)($_GET['action'] ?? $body['action'] ?? 'state');
$token = cleanToken((string)($body['token'] ?? $_GET['token'] ?? ''));

// --- AUTH ENDPOINTS ---

if ($action === 'register' && $method === 'POST') {
    $username = cleanName((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    $confirm = (string)($body['confirmPassword'] ?? '');

    if (strlen($username) < 3) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Username minimal 3 karakter']);
        exit;
    }
    if (!preg_match('/^[\p{L}\p{N}_ .-]+$/u', $username)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Username hanya boleh huruf, angka, spasi, titik, _ atau -']);
        exit;
    }
    if (strlen($password) < 4) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Password minimal 4 karakter']);
        exit;
    }
    if ($password !== $confirm) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Konfirmasi password tidak cocok']);
        exit;
    }

    $userKey = lowerStr($username);
    $created = withLockedJson(USERS_FILE, static function (array &$users) use ($userKey, $username, $password) {
        if (isset($users[$userKey])) {
            return null;
        }
        $users[$userKey] = [
            'username' => $username,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'bestScore' => 0,
            'totalKills' => 0,
            'totalGames' => 0,
            'color' => 'green',
            'shape' => 'smooth',
            'createdAt' => time(),
        ];
        return sanitizeUserPublic($users[$userKey]);
    });

    if ($created === null) {
        http_response_code(409);
        echo json_encode(['ok' => false, 'error' => 'Username sudah terdaftar, silakan pilih nama lain atau Login']);
        exit;
    }

    $newToken = createSessionForUser($userKey);
    echo json_encode(['ok' => true, 'token' => $newToken, 'user' => $created]);
    exit;
}

if ($action === 'login' && $method === 'POST') {
    $username = cleanName((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    $userKey = lowerStr($username);

    if ($username === '' || $password === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Username dan password wajib diisi']);
        exit;
    }

    $user = withLockedJson(USERS_FILE, static function (array &$users) use ($userKey, $password) {
        if (!isset($users[$userKey]) || !is_array($users[$userKey])) {
            return null;
        }
        $hash = (string)($users[$userKey]['passwordHash'] ?? '');
        if (!password_verify($password, $hash)) {
            return false;
        }
        return sanitizeUserPublic($users[$userKey]);
    });

    if ($user === null || $user === false) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Username atau password salah']);
        exit;
    }

    $newToken = createSessionForUser($userKey);
    echo json_encode(['ok' => true, 'token' => $newToken, 'user' => $user]);
    exit;
}

if ($action === 'me') {
    $user = getUserByToken($token);
    if (!$user) {
        echo json_encode(['ok' => false, 'error' => 'Sesi tidak ditemukan']);
        exit;
    }
    echo json_encode(['ok' => true, 'user' => $user]);
    exit;
}

if ($action === 'logout') {
    if ($token !== '') {
        withLockedJson(SESSIONS_FILE, static function (array &$sessions) use ($token): bool {
            unset($sessions[$token]);
            return true;
        });
    }
    $clientId = cleanClientId((string)($body['clientId'] ?? $_GET['clientId'] ?? ''));
    removeClientFromAllRooms($clientId);
    echo json_encode(['ok' => true]);
    exit;
}

if ($action === 'leave') {
    $clientId = cleanClientId((string)($body['clientId'] ?? $_GET['clientId'] ?? ''));
    if ($clientId !== '') {
        withLockedJson(ACTIVE_FILE, static function (array &$users) use ($clientId): bool {
            unset($users[$clientId]);
            return true;
        });
        removeClientFromAllRooms($clientId);
    }
    echo json_encode(['ok' => true]);
    exit;
}

// --- ROOM MANAGEMENT ENDPOINTS ---

if ($action === 'room_create' && $method === 'POST') {
    $user = getUserByToken($token);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Silakan login terlebih dahulu']);
        exit;
    }

    $requested = cleanRoomCode((string)($body['roomCode'] ?? ''));
    if ($requested !== '' && (strlen($requested) < 3 || $requested === 'PUBLIC')) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Kode ruangan custom minimal 3 karakter (dan bukan PUBLIC)']);
        exit;
    }

    $reqSettings = is_array($body['settings'] ?? null) ? $body['settings'] : [];

    $result = withLockedJson(ROOMS_FILE, static function (array &$rooms) use ($requested, $user, $reqSettings): array {
        $now = time();
        pruneRooms($rooms, $now);

        $code = $requested;
        if ($code === '') {
            do {
                $code = generateRoomCode();
            } while (isset($rooms[$code]));
        } elseif (isset($rooms[$code])) {
            return ['ok' => false, 'error' => "Kode ruangan {$code} sudah dipakai. Klik Gabung atau pakai kode lain."];
        }

        $rooms[$code] = createRoomStruct($code, true, $user['username'], $reqSettings);
        return [
            'ok' => true,
            'room' => [
                'code' => $code,
                'isCustom' => true,
                'createdBy' => $user['username'],
                'isHost' => true,
                'count' => 0,
                'maxPlayers' => MAX_ROOM_PLAYERS,
                'settings' => getRoomSettings($rooms[$code]),
            ],
        ];
    });

    if (empty($result['ok'])) {
        http_response_code(409);
    }
    echo json_encode($result);
    exit;
}

if ($action === 'room_settings' && $method === 'POST') {
    $user = getUserByToken($token);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Silakan login terlebih dahulu']);
        exit;
    }

    $code = cleanRoomCode((string)($body['roomCode'] ?? ''));
    if ($code === '' || $code === 'PUBLIC') {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Pengaturan Arena Bebas tidak dapat diubah']);
        exit;
    }

    $reqSettings = is_array($body['settings'] ?? null) ? $body['settings'] : [];
    $result = withLockedJson(ROOMS_FILE, static function (array &$rooms) use ($code, $reqSettings, $user): array {
        $now = time();
        pruneRooms($rooms, $now);
        if (!isset($rooms[$code]) || empty($rooms[$code]['isCustom'])) {
            return ['ok' => false, 'httpCode' => 404, 'error' => 'Custom Room tidak ditemukan'];
        }
        $owner = (string)($rooms[$code]['createdBy'] ?? '');
        if ($owner === '' || lowerStr($owner) !== lowerStr($user['username'])) {
            return ['ok' => false, 'httpCode' => 403, 'error' => 'Hanya pembuat room (Host) yang bisa mengubah pengaturan room ini'];
        }
        $rooms[$code]['settings'] = [
            'bombs' => array_key_exists('bombs', $reqSettings) ? (bool)$reqSettings['bombs'] : true,
            'xp' => array_key_exists('xp', $reqSettings) ? (bool)$reqSettings['xp'] : true,
            'bots' => array_key_exists('bots', $reqSettings) ? (bool)$reqSettings['bots'] : true,
        ];
        $rooms[$code]['lastActivity'] = $now;
        return [
            'ok' => true,
            'createdBy' => $owner,
            'settings' => getRoomSettings($rooms[$code]),
        ];
    });

    if (empty($result['ok'])) {
        http_response_code((int)($result['httpCode'] ?? 400));
        unset($result['httpCode']);
    }
    echo json_encode($result);
    exit;
}

if ($action === 'room_join') {
    $user = getUserByToken($token);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Silakan login terlebih dahulu']);
        exit;
    }

    $clientId = cleanClientId((string)($body['clientId'] ?? $_GET['clientId'] ?? ''));
    $code = cleanRoomCode((string)($body['roomCode'] ?? $_GET['roomCode'] ?? 'PUBLIC'));
    if ($code === '') {
        $code = 'PUBLIC';
    }

    $result = withLockedJson(ROOMS_FILE, static function (array &$rooms) use ($code, $clientId, $user): array {
        $now = time();
        pruneRooms($rooms, $now);

        if (!isset($rooms[$code])) {
            return ['ok' => false, 'code' => 404, 'error' => "Ruangan {$code} tidak ditemukan. Periksa kode ruangan lagi."];
        }

        $room = &$rooms[$code];
        $count = count($room['players']);
        $alreadyInside = $clientId !== '' && isset($room['players'][$clientId]);

        if (!$alreadyInside && $count >= MAX_ROOM_PLAYERS) {
            return ['ok' => false, 'code' => 403, 'error' => "Ruangan {$code} sudah penuh ({$count}/" . MAX_ROOM_PLAYERS . " pemain)!"];
        }

        $room['lastActivity'] = $now;
        $owner = (string)($room['createdBy'] ?? '');
        $isCustom = !empty($room['isCustom']);
        return [
            'ok' => true,
            'room' => [
                'code' => $code,
                'isCustom' => $isCustom,
                'createdBy' => $owner,
                'isHost' => $isCustom && $owner !== '' && lowerStr($owner) === lowerStr($user['username']),
                'count' => $count,
                'maxPlayers' => MAX_ROOM_PLAYERS,
                'settings' => getRoomSettings($room),
            ],
        ];
    });

    if (empty($result['ok'])) {
        http_response_code((int)($result['code'] ?? 400));
        unset($result['code']);
    }
    echo json_encode($result);
    exit;
}

// --- MULTIPLAYER ARENA SYNC & DEATH ---

if ($action === 'mp_sync' && $method === 'POST') {
    $user = getUserByToken($token);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Silakan login terlebih dahulu']);
        exit;
    }

    $clientId = cleanClientId((string)($body['clientId'] ?? ''));
    $roomCode = cleanRoomCode((string)($body['roomCode'] ?? 'PUBLIC'));
    if ($roomCode === '') {
        $roomCode = 'PUBLIC';
    }
    $alive = !empty($body['alive']);
    $clientWorldVer = (int)($body['worldVersion'] ?? 0);
    $eatenIds = is_array($body['eatenIds'] ?? null) ? $body['eatenIds'] : [];
    $color = in_array((string)($body['color'] ?? ''), VALID_COLORS, true) ? (string)$body['color'] : $user['color'];
    $shape = in_array((string)($body['shape'] ?? ''), VALID_SHAPES, true) ? (string)$body['shape'] : $user['shape'];
    $score = max(0, (int)($body['score'] ?? 0));

    $activeInfo = updateHeartbeat($clientId, $user['username']);

    $userKey = lowerStr($user['username']);
    $updatedUser = withLockedJson(USERS_FILE, static function (array &$users) use ($userKey, $score, $color, $shape): ?array {
        if (!isset($users[$userKey])) {
            return null;
        }
        $users[$userKey]['color'] = $color;
        $users[$userKey]['shape'] = $shape;
        if ($score > (int)($users[$userKey]['bestScore'] ?? 0)) {
            $users[$userKey]['bestScore'] = $score;
        }
        return sanitizeUserPublic($users[$userKey]);
    });

    if ($score > 0) {
        upsertLeaderboardScore($user['username'], $score, $color);
    }

    $now = time();
    $ptsRaw = is_array($body['pts'] ?? null) ? array_slice($body['pts'], 0, 36) : [];
    $ptsClean = [];
    foreach ($ptsRaw as $pt) {
        if (is_array($pt) && count($pt) >= 2) {
            $ptsClean[] = [(int)round((float)$pt[0]), (int)round((float)$pt[1])];
        }
    }

    $roomSync = withLockedJson(ROOMS_FILE, static function (array &$rooms) use (
        $roomCode,
        $clientId,
        $alive,
        $user,
        $body,
        $color,
        $shape,
        $score,
        $ptsClean,
        $eatenIds,
        $now
    ): array {
        pruneRooms($rooms, $now);

        if (!isset($rooms[$roomCode])) {
            return ['ok' => false, 'httpCode' => 404, 'error' => "Ruangan {$roomCode} sudah tidak ada."];
        }

        // Remove client from any OTHER room they might have left
        foreach ($rooms as $otherCode => &$otherRoom) {
            if ($otherCode !== $roomCode) {
                unset($otherRoom['players'][$clientId]);
            }
        }
        unset($otherRoom);

        $room = &$rooms[$roomCode];
        $room['lastActivity'] = $now;

        if (!isset($room['world']) || !is_array($room['world'])) {
            $room['world'] = ['version' => 1, 'nextOrbId' => 1, 'orbs' => []];
        }
        ensureWorldInitialized($room['world']);

        // Check 15-player capacity when entering alive
        $alreadyInside = $clientId !== '' && isset($room['players'][$clientId]);
        if ($alive && !$alreadyInside && count($room['players']) >= MAX_ROOM_PLAYERS) {
            return [
                'ok' => false,
                'httpCode' => 403,
                'roomFull' => true,
                'error' => "Ruangan {$roomCode} penuh (" . MAX_ROOM_PLAYERS . "/" . MAX_ROOM_PLAYERS . " pemain)!",
            ];
        }

        // Process eaten orbs in this room
        if (!empty($eatenIds)) {
            $eatenMap = [];
            foreach ($eatenIds as $eid) {
                $eatenMap[(int)$eid] = true;
            }
            $removed = false;
            $remaining = [];
            foreach ($room['world']['orbs'] as $orb) {
                if (isset($eatenMap[(int)($orb['id'] ?? 0)])) {
                    $removed = true;
                    continue;
                }
                $remaining[] = $orb;
            }
            if ($removed) {
                $room['world']['orbs'] = $remaining;
                ensureWorldInitialized($room['world']);
                $room['world']['version'] = ((int)$room['world']['version']) + 1;
            }
        }

        // Update caller's snake
        if ($clientId !== '') {
            if ($alive && count($ptsClean) >= 2) {
                $room['players'][$clientId] = [
                    'id' => $clientId,
                    'name' => $user['username'],
                    'x' => (int)round((float)($body['x'] ?? 0)),
                    'y' => (int)round((float)($body['y'] ?? 0)),
                    'angle' => round((float)($body['angle'] ?? 0), 3),
                    'radius' => round(max(9.0, min(26.0, (float)($body['radius'] ?? 11))), 1),
                    'score' => $score,
                    'color' => $color,
                    'shape' => $shape,
                    'boosting' => !empty($body['boosting']),
                    'pts' => $ptsClean,
                    'updatedAt' => $now,
                ];
            } else {
                unset($room['players'][$clientId]);
            }
        }

        $owner = (string)($room['createdBy'] ?? '');
        $isCustom = !empty($room['isCustom']);
        $others = [];
        foreach ($room['players'] as $pid => $pdata) {
            if ($pid !== $clientId) {
                $pdata['isHost'] = $isCustom && $owner !== '' && lowerStr($owner) === lowerStr((string)($pdata['name'] ?? ''));
                $others[] = $pdata;
            }
        }

        return [
            'ok' => true,
            'roomCode' => $roomCode,
            'isCustom' => $isCustom,
            'createdBy' => $owner,
            'isHost' => $isCustom && $owner !== '' && lowerStr($owner) === lowerStr($user['username']),
            'roomCount' => count($room['players']),
            'maxPlayers' => MAX_ROOM_PLAYERS,
            'settings' => getRoomSettings($room),
            'players' => $others,
            'worldVersion' => (int)$room['world']['version'],
            'orbs' => $room['world']['orbs'],
        ];
    });

    if (empty($roomSync['ok'])) {
        http_response_code((int)($roomSync['httpCode'] ?? 400));
        unset($roomSync['httpCode']);
        echo json_encode($roomSync);
        exit;
    }

    $leaderboard = withLockedJson(SCORES_FILE, static function (array &$scores): array {
        sortScores($scores);
        return array_slice($scores, 0, MAX_LEADERBOARD_ENTRIES);
    });

    $resp = [
        'ok' => true,
        'activeCount' => $activeInfo['count'] ?? 1,
        'activeNames' => $activeInfo['names'] ?? [],
        'roomCode' => $roomSync['roomCode'],
        'isCustom' => $roomSync['isCustom'],
        'createdBy' => $roomSync['createdBy'],
        'isHost' => $roomSync['isHost'],
        'roomCount' => $roomSync['roomCount'],
        'maxPlayers' => $roomSync['maxPlayers'],
        'settings' => $roomSync['settings'],
        'players' => $roomSync['players'],
        'worldVersion' => $roomSync['worldVersion'],
        'leaderboard' => $leaderboard ?? [],
        'user' => $updatedUser ?? $user,
    ];

    if ($clientWorldVer !== $roomSync['worldVersion']) {
        $resp['orbs'] = $roomSync['orbs'];
    }

    echo json_encode($resp);
    exit;
}

if ($action === 'mp_die' && $method === 'POST') {
    $user = getUserByToken($token);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Unauthorized']);
        exit;
    }

    $clientId = cleanClientId((string)($body['clientId'] ?? ''));
    $roomCode = cleanRoomCode((string)($body['roomCode'] ?? 'PUBLIC'));
    if ($roomCode === '') {
        $roomCode = 'PUBLIC';
    }
    $score = max(0, (int)($body['score'] ?? 0));
    $color = in_array((string)($body['color'] ?? ''), VALID_COLORS, true) ? (string)$body['color'] : $user['color'];
    $killedBy = cleanName((string)($body['killedBy'] ?? ''));
    $dropPoints = is_array($body['dropPoints'] ?? null) ? array_slice($body['dropPoints'], 0, 26) : [];
    $isSoloAi = !empty($body['soloAi']);

    if (!$isSoloAi) {
        $colorIdxMap = ['red' => 0, 'blue' => 1, 'yellow' => 2, 'green' => 3, 'black' => 4];
        $lootColorIdx = $colorIdxMap[$color] ?? 3;
        $now = time();

        withLockedJson(ROOMS_FILE, static function (array &$rooms) use ($roomCode, $clientId, $dropPoints, $lootColorIdx, $now): bool {
            pruneRooms($rooms, $now);
            if (!isset($rooms[$roomCode])) {
                return false;
            }
            $room = &$rooms[$roomCode];
            if ($clientId !== '') {
                unset($room['players'][$clientId]);
            }
            if (!empty($dropPoints)) {
                ensureWorldInitialized($room['world']);
                foreach ($dropPoints as $pt) {
                    if (!is_array($pt) || count($pt) < 2) {
                        continue;
                    }
                    $lx = (int)round((float)$pt[0]) + mt_rand(-12, 12);
                    $ly = (int)round((float)$pt[1]) + mt_rand(-12, 12);
                    $dist = hypot($lx, $ly);
                    if ($dist > WORLD_RADIUS - 35) {
                        $scale = (WORLD_RADIUS - 35) / $dist;
                        $lx = (int)round($lx * $scale);
                        $ly = (int)round($ly * $scale);
                    }
                    $room['world']['orbs'][] = [
                        'id' => $room['world']['nextOrbId']++,
                        'x' => $lx,
                        'y' => $ly,
                        'v' => 2,
                        'c' => $lootColorIdx,
                        't' => $now,
                    ];
                }
                if (count($room['world']['orbs']) > 220) {
                    $room['world']['orbs'] = array_slice($room['world']['orbs'], -220);
                }
                $room['world']['version'] = ((int)$room['world']['version']) + 1;
            }
            return true;
        });
    }

    $userKey = lowerStr($user['username']);
    $botKills = max(0, (int)($body['botKills'] ?? 0));
    $updatedUser = withLockedJson(USERS_FILE, static function (array &$users) use ($userKey, $score, $killedBy, $botKills): ?array {
        if (isset($users[$userKey])) {
            $users[$userKey]['totalGames'] = ((int)($users[$userKey]['totalGames'] ?? 0)) + 1;
            if ($botKills > 0) {
                $users[$userKey]['totalKills'] = ((int)($users[$userKey]['totalKills'] ?? 0)) + $botKills;
            }
            if ($score > (int)($users[$userKey]['bestScore'] ?? 0)) {
                $users[$userKey]['bestScore'] = $score;
            }
        }
        if ($killedBy !== '') {
            $killerKey = lowerStr($killedBy);
            if ($killerKey !== $userKey && isset($users[$killerKey])) {
                $users[$killerKey]['totalKills'] = ((int)($users[$killerKey]['totalKills'] ?? 0)) + 1;
            }
        }
        return isset($users[$userKey]) ? sanitizeUserPublic($users[$userKey]) : null;
    });

    $leaderboard = upsertLeaderboardScore($user['username'], $score, $color);

    echo json_encode([
        'ok' => true,
        'user' => $updatedUser ?? $user,
        'leaderboard' => $leaderboard,
    ]);
    exit;
}

if ($action === 'score' && $method === 'POST') {
    $name = cleanName((string)($body['name'] ?? ''));
    $score = max(0, (int)($body['score'] ?? 0));
    $color = in_array((string)($body['color'] ?? ''), VALID_COLORS, true) ? (string)$body['color'] : 'green';
    if ($name === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Nama pemain wajib diisi']);
        exit;
    }
    $leaderboard = upsertLeaderboardScore($name, $score, $color);
    echo json_encode(['ok' => true, 'leaderboard' => $leaderboard]);
    exit;
}

// Default: heartbeat + fetch state + public/current room count
$clientId = cleanClientId((string)($_GET['clientId'] ?? $body['clientId'] ?? ''));
$playerName = cleanName((string)($_GET['name'] ?? $body['name'] ?? ''));
$roomCode = cleanRoomCode((string)($_GET['roomCode'] ?? $body['roomCode'] ?? 'PUBLIC'));
if ($roomCode === '') {
    $roomCode = 'PUBLIC';
}

$activeInfo = updateHeartbeat($clientId, $playerName);

$roomStats = withLockedJson(ROOMS_FILE, static function (array &$rooms) use ($roomCode): array {
    $now = time();
    pruneRooms($rooms, $now);
    $exists = isset($rooms[$roomCode]);
    $room = $exists ? $rooms[$roomCode] : null;
    $isCustom = $room ? !empty($room['isCustom']) : false;
    return [
        'code' => $roomCode,
        'isCustom' => $isCustom,
        'createdBy' => $room ? (string)($room['createdBy'] ?? '') : '',
        'count' => $room ? count($room['players']) : 0,
        'maxPlayers' => MAX_ROOM_PLAYERS,
        'exists' => $exists,
        'settings' => $room ? getRoomSettings($room) : null,
    ];
});

$leaderboard = withLockedJson(SCORES_FILE, static function (array &$scores): array {
    sortScores($scores);
    return array_slice($scores, 0, MAX_LEADERBOARD_ENTRIES);
});

echo json_encode([
    'ok' => true,
    'activeCount' => $activeInfo['count'] ?? 1,
    'activeNames' => $activeInfo['names'] ?? [],
    'room' => $roomStats ?? ['code' => 'PUBLIC', 'count' => 0, 'maxPlayers' => MAX_ROOM_PLAYERS, 'exists' => true],
    'leaderboard' => $leaderboard ?? [],
]);
