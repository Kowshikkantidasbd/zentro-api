<?php

declare(strict_types=1);

require_once __DIR__ . '/../src/Database.php';
require_once __DIR__ . '/../src/AuthController.php';
require_once __DIR__ . '/../src/PaymentController.php';
require_once __DIR__ . '/../src/AiController.php';

use DigitalShop\Backend\Database;
use DigitalShop\Backend\AuthController;
use DigitalShop\Backend\PaymentController;
use DigitalShop\Backend\AiController;

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . ($_SERVER['HTTP_ORIGIN'] ?? '*'));
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$db = new Database();
$auth = new AuthController($db);
$payments = new PaymentController($db);
$ai = new AiController();

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'];
$rawBody = file_get_contents('php://input') ?: '{}';
$body = json_decode($rawBody, true);
if (!is_array($body)) {
    $body = [];
}

$respond = static function (int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
};

if ($uriPath === '/api/health' && $method === 'GET') {
    $respond(200, [
        'status' => 'ok',
        'runtime' => 'php-' . PHP_VERSION,
        'mongoConnected' => $db->isMongoConnected(),
        'betterAuthEnabled' => true,
        'paymentGatewayEnabled' => true,
        'timestamp' => gmdate('c'),
    ]);
}

if ($uriPath === '/api/auth/get-session' && $method === 'GET') {
    $respond(200, $auth->getSession());
}
if ($uriPath === '/api/auth/sign-up/email' && $method === 'POST') {
    $res = $auth->signUpEmail($body);
    $respond($res['status'], $res['body']);
}
if ($uriPath === '/api/auth/sign-in/email' && $method === 'POST') {
    $res = $auth->signInEmail($body);
    $respond($res['status'], $res['body']);
}
if ($uriPath === '/api/auth/sign-out' && $method === 'POST') {
    $res = $auth->signOut();
    $respond($res['status'], $res['body']);
}

if ($uriPath === '/api/payments/methods' && $method === 'GET') {
    $respond(200, $payments->listMethods());
}
if ($uriPath === '/api/payments/verify' && $method === 'POST') {
    $res = $payments->verify($body);
    $respond($res['status'], $res['body']);
}

if ($uriPath === '/api/gemini/product-chat' && $method === 'POST') {
    $res = $ai->fastChat($body);
    $respond($res['status'], $res['body']);
}

$respond(404, ['error' => 'Endpoint not found', 'path' => $uriPath]);
