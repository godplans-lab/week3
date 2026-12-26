<?php
/**
 * Andaluz AI – the agent's natural voice (voice conversation, js/chat-voice.js).
 * Turns one piece of an answer into speech with Microsoft Azure neural voices and returns MP3.
 * The key is entered by the administrator (Settings) and never leaves the server. Without a key, or when the
 * monthly limit is reached, it answers 503 "no_voice" and the visitor's own device reads the answer instead.
 */
require __DIR__ . '/lib-admin.php';
require_once __DIR__ . '/lib-store.php';
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') az_json(['error' => 'Method not allowed'], 405);
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !preg_match('#^https?://(www\.)?andaluzai\.com$#i', $origin)
    && !preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) az_json(['error' => 'Forbidden'], 403);

$in = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true);
$text = trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string) ($in['text'] ?? '')) ?? '');
if ($text === '') az_json(['error' => 'No text.'], 400);
$text = mb_substr($text, 0, 900);

$isAdmin = false;
if (!empty($_COOKIE['__Host-azadm'])) { $isAdmin = az_is_admin(); @session_write_close(); }

// Before launch every agent is paused: only the signed-in administrator may use the paid voice.
if (!$isAdmin) {
    $live = false;
    foreach (az_agents() as $a) if (!empty($a['enabled'])) { $live = true; break; }
    if (!$live) az_json(['error' => 'The agents are paused.', 'code' => 'no_voice'], 503);
    // Per visitor: 20,000 characters (about 20 minutes of speech) per 10 minutes.
    $file = sys_get_temp_dir() . '/andaluz_rl_speak_' . md5(az_client_ip());
    $hits = is_file($file) ? array_filter(json_decode((string) @file_get_contents($file), true) ?: [], fn($h) => $h[0] > time() - 600) : [];
    if (array_sum(array_column($hits, 1)) > 20000) az_json(['error' => 'Too much speech. Please wait a few minutes.', 'code' => 'no_voice'], 429);
    $hits[] = [time(), mb_strlen($text)];
    @file_put_contents($file, json_encode(array_values($hits)), LOCK_EX);
}

$key = az_setting('azure_speech_key');
$region = az_setting('azure_speech_region', 'westeurope');
if ($key === '') az_json(['error' => 'No voice key yet.', 'code' => 'no_voice'], 503);

// Cost limit: characters per calendar month (Azure's free plan gives 500,000).
$month = date('Ym'); $max = (int) az_setting('voice_monthly_limit', 480000); $over = false;
az_update('voice-usage', function ($u) use ($month, $max, $text, &$over) {
    $used = (int) ($u[$month] ?? 0);
    if ($used + mb_strlen($text) > $max) { $over = true; return $u; }
    return [$month => $used + mb_strlen($text)];
});
if ($over) az_json(['error' => 'Monthly voice limit reached.', 'code' => 'no_voice'], 503);

[$locale, $voice] = AZ_VOICES[(string) ($in['lang'] ?? '')] ?? AZ_VOICE_ANY;
[$status, $mp3] = az_azure_speak($key, $region, $locale, $voice, $text);
if ($status === 400 && $voice !== AZ_VOICE_ANY[1]) [$status, $mp3] = az_azure_speak($key, $region, AZ_VOICE_ANY[0], AZ_VOICE_ANY[1], $text);   // voice not offered in this region
if ($status !== 200 || strlen($mp3) < 200) {
    error_log('Voice error: Azure answered ' . $status . ' ' . substr($mp3, 0, 200));
    az_json(['error' => 'The voice service did not answer.', 'code' => 'no_voice'], 503);
}
header('Content-Type: audio/mpeg');
header('Content-Length: ' . strlen($mp3));
echo $mp3;
