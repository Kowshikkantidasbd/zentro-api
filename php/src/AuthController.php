<?php

declare(strict_types=1);

namespace DigitalShop\Backend;

final class AuthController
{
    private const COOKIE_NAME = 'better-auth.session_token';

    public function __construct(private Database $db)
    {
    }

    private function secret(): string
    {
        return getenv('BETTER_AUTH_SECRET') ?: 'digital-shop-tm-better-auth-dev-secret-2026';
    }

    private function signToken(array $payload): string
    {
        $encoded = rtrim(strtr(base64_encode(json_encode($payload)), '+/', '-_'), '=');
        $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $encoded, $this->secret(), true)), '+/', '-_'), '=');
        return $encoded . '.' . $sig;
    }

    public function verifyToken(?string $token): ?array
    {
        if (!$token || !str_contains($token, '.')) {
            return null;
        }
        [$encoded, $sig] = explode('.', $token, 2);
        $expected = rtrim(strtr(base64_encode(hash_hmac('sha256', $encoded, $this->secret(), true)), '+/', '-_'), '=');
        if (!hash_equals($expected, $sig)) {
            return null;
        }
        $json = base64_decode(strtr($encoded, '-_', '+/'));
        $data = json_decode($json ?: '', true);
        if (!is_array($data) || ($data['exp'] ?? 0) < time()) {
            return null;
        }
        return $data;
    }

    private function setSessionCookie(array $user): string
    {
        $exp = time() + (7 * 86400);
        $token = $this->signToken([
            'uid' => $user['id'],
            'email' => $user['email'],
            'name' => $user['name'],
            'role' => $user['role'] ?? 'user',
            'provider' => $user['provider'] ?? 'credential',
            'exp' => $exp,
        ]);

        setcookie(self::COOKIE_NAME, $token, [
            'expires' => $exp,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
        ]);

        return $token;
    }

    public function getSession(): array
    {
        $token = $_COOKIE[self::COOKIE_NAME] ?? null;
        if (!$token && isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $token = str_ireplace('Bearer ', '', trim($_SERVER['HTTP_AUTHORIZATION']));
        }
        $session = $this->verifyToken($token);
        if (!$session) {
            return ['session' => null, 'user' => null];
        }
        $stored = $this->db->findById('users', $session['uid']) ?? [];
        return [
            'session' => [
                'token' => $token,
                'expiresAt' => gmdate('c', (int)$session['exp']),
                'provider' => $session['provider'] ?? 'credential',
            ],
            'user' => array_merge($stored, [
                'id' => $session['uid'],
                'email' => $session['email'],
                'name' => $stored['name'] ?? $session['name'],
                'role' => $stored['role'] ?? $session['role'] ?? 'user',
            ]),
        ];
    }

    public function signUpEmail(array $body): array
    {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        $name = trim((string)($body['name'] ?? ''));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['status' => 400, 'body' => ['error' => 'Invalid email address']];
        }
        if (strlen($password) < 8) {
            return ['status' => 400, 'body' => ['error' => 'Password must be at least 8 characters']];
        }
        if ($this->db->findOneByField('users', 'email', $email) !== null) {
            return ['status' => 409, 'body' => ['error' => 'An account with this email already exists']];
        }

        $uid = 'ba_' . bin2hex(random_bytes(8));
        $user = [
            'id' => $uid,
            'name' => $name !== '' ? $name : explode('@', $email)[0],
            'username' => trim((string)($body['username'] ?? '')),
            'email' => $email,
            'phone' => trim((string)($body['phone'] ?? '')),
            'role' => 'user',
            'provider' => 'credential',
            'passwordHash' => password_hash($password, PASSWORD_ARGON2ID),
            'addresses' => [],
            'joinedAt' => gmdate('c'),
        ];

        $this->db->saveDocument('users', $uid, $user);
        unset($user['passwordHash']);
        $token = $this->setSessionCookie($user);

        return ['status' => 200, 'body' => ['user' => $user, 'token' => $token]];
    }

    public function signInEmail(array $body): array
    {
        $email = strtolower(trim((string)($body['email'] ?? $body['identifier'] ?? '')));
        $password = (string)($body['password'] ?? '');

        $stored = $this->db->findOneByField('users', 'email', $email);
        if (!$stored || empty($stored['passwordHash']) || !password_verify($password, $stored['passwordHash'])) {
            return ['status' => 401, 'body' => ['error' => 'Invalid email or password']];
        }

        unset($stored['passwordHash']);
        $token = $this->setSessionCookie($stored);
        return ['status' => 200, 'body' => ['user' => $stored, 'token' => $token]];
    }

    public function signOut(): array
    {
        setcookie(self::COOKIE_NAME, '', ['expires' => time() - 3600, 'path' => '/', 'httponly' => true]);
        return ['status' => 200, 'body' => ['success' => true]];
    }
}
