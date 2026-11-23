<?php

declare(strict_types=1);

namespace DigitalShop\Backend;

final class AiController
{
    public function fastChat(array $body): array
    {
        $userMessage = trim((string)($body['userMessage'] ?? ''));
        if ($userMessage === '') {
            return ['status' => 400, 'body' => ['error' => 'userMessage is required']];
        }

        $apiKey = getenv('GEMINI_API_KEY') ?: '';
        if ($apiKey === '') {
            return [
                'status' => 200,
                'body' => [
                    'reply' => 'Digital Shop T.M Express Support: Dhaka delivery takes 1-2 days (৳60), nationwide 2-4 days (৳120). Free shipping on orders ৳1,500+!',
                    'source' => 'php-instant-fallback',
                ],
            ];
        }

        $model = getenv('GEMINI_FAST_MODEL') ?: 'gemini-3.1-flash-lite';
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key=" . urlencode($apiKey);

        $payload = json_encode([
            'contents' => [['role' => 'user', 'parts' => [['text' => $userMessage]]]],
            'systemInstruction' => ['parts' => [['text' => 'You are the ultra-fast Digital Shop T.M AI concierge. Reply in 1-2 concise sentences matching the user language (English or Bangla).']]],
            'generationConfig' => ['maxOutputTokens' => 160, 'temperature' => 0.3],
        ]);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_TIMEOUT => 5,
        ]);
        $raw = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($code === 200 && is_string($raw)) {
            $json = json_decode($raw, true);
            $text = $json['candidates'][0]['content']['parts'][0]['text'] ?? null;
            if ($text) {
                return ['status' => 200, 'body' => ['reply' => trim($text), 'source' => 'gemini-php']];
            }
        }

        return [
            'status' => 200,
            'body' => [
                'reply' => 'Hotline: +880 9612-880000 | Delivery: 1-2 days in Dhaka. Ask about any product price or coupon!',
                'source' => 'php-fallback',
            ],
        ];
    }
}
