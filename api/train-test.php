<?php
/**
 * Andaluz AI – "Test as a visitor" in the Fine-tune tab: the agent answers exactly as it does on the website
 * (same instructions, rules and knowledge), also while it is paused. Only for the signed-in administrator.
 */
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
require __DIR__ . '/lib-admin.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') az_json(['error' => 'Method not allowed'], 405);
az_require_admin();
$agents = az_agents();
$key = (string) ($_GET['agent'] ?? '');
if (!isset($agents[$key])) az_json(['error' => 'Unknown agent.'], 404);
session_write_close();
define('AZ_PREVIEW', true);
$AGENT_PROMPT = $agents[$key]['prompt'];
$AGENT_NAME = (string) $agents[$key]['label'];
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/chemist.php';
