<?php

declare(strict_types=1);

namespace DigitalShop\Backend;

final class PaymentController
{
    public function __construct(private Database $db)
    {
    }

    public function listMethods(): array
    {
        return [
            'success' => true,
            'currency' => 'BDT',
            'methods' => [
                ['id' => 'cod', 'label' => 'Cash on Delivery', 'enabled' => true],
                ['id' => 'bkash', 'label' => 'bKash', 'enabled' => true, 'merchantNumber' => '01700-112233'],
                ['id' => 'nagad', 'label' => 'Nagad', 'enabled' => true, 'merchantNumber' => '01700-112233'],
                ['id' => 'rocket', 'label' => 'Rocket', 'enabled' => true, 'merchantNumber' => '01700-112233'],
                ['id' => 'card', 'label' => 'Visa / Mastercard / Amex', 'enabled' => true, 'gateway' => 'SSLCommerz'],
            ],
        ];
    }

    public function verify(array $body): array
    {
        $method = strtolower(trim((string)($body['paymentMethod'] ?? 'cod')));
        $amount = round((float)($body['amount'] ?? 0));
        if ($amount <= 0) {
            return ['status' => 400, 'body' => ['verified' => false, 'error' => 'Payment amount must be greater than zero']];
        }

        if ($method === 'cod') {
            $paymentId = 'PAY-COD-' . strtoupper(bin2hex(random_bytes(4)));
            $record = ['paymentId' => $paymentId, 'method' => 'cod', 'amount' => $amount, 'status' => 'pending_cod'];
            $this->db->saveDocument('payments', $paymentId, $record);
            return ['status' => 200, 'body' => ['verified' => true, 'paymentId' => $paymentId, 'paymentStatus' => 'unpaid']];
        }

        if (in_array($method, ['bkash', 'nagad', 'rocket'], true)) {
            $digits = preg_replace('/\D/', '', (string)($body['senderNumber'] ?? ''));
            if (strlen($digits) === 13 && str_starts_with($digits, '88')) {
                $digits = substr($digits, 2);
            }
            if (!preg_match('/^01[3-9]\d{8}$/', $digits)) {
                return ['status' => 400, 'body' => ['verified' => false, 'error' => 'Enter a valid 11-digit BD mobile number']];
            }
            $trx = strtoupper(trim((string)($body['transactionId'] ?? '')));
            if (!preg_match('/^[A-Z0-9]{6,24}$/', $trx)) {
                return ['status' => 400, 'body' => ['verified' => false, 'error' => 'Enter a valid Transaction ID (6-24 chars)']];
            }
            $paymentId = 'PAY-' . strtoupper($method) . '-' . strtoupper(bin2hex(random_bytes(4)));
            $this->db->saveDocument('payments', $paymentId, [
                'paymentId' => $paymentId,
                'method' => $method,
                'amount' => $amount,
                'senderNumber' => $digits,
                'transactionId' => $trx,
                'status' => 'verified',
            ]);
            return ['status' => 200, 'body' => ['verified' => true, 'paymentId' => $paymentId, 'transactionId' => $trx, 'paymentStatus' => 'paid']];
        }

        if ($method === 'card') {
            $digits = preg_replace('/\D/', '', (string)($body['cardNumber'] ?? ''));
            if (!$this->luhnCheck($digits)) {
                return ['status' => 400, 'body' => ['verified' => false, 'error' => 'Invalid card number']];
            }
            $trx = 'SSL-' . strtoupper(bin2hex(random_bytes(5)));
            $paymentId = 'PAY-CARD-' . strtoupper(bin2hex(random_bytes(4)));
            $this->db->saveDocument('payments', $paymentId, [
                'paymentId' => $paymentId,
                'method' => 'card',
                'amount' => $amount,
                'transactionId' => $trx,
                'cardLast4' => substr($digits, -4),
                'status' => 'verified',
            ]);
            return ['status' => 200, 'body' => ['verified' => true, 'paymentId' => $paymentId, 'transactionId' => $trx, 'paymentStatus' => 'paid']];
        }

        return ['status' => 400, 'body' => ['verified' => false, 'error' => 'Unsupported payment method']];
    }

    private function luhnCheck(string $digits): bool
    {
        if (strlen($digits) < 13 || strlen($digits) > 19) {
            return false;
        }
        $sum = 0;
        $alt = false;
        for ($i = strlen($digits) - 1; $i >= 0; $i--) {
            $n = (int)$digits[$i];
            if ($alt) {
                $n *= 2;
                if ($n > 9) {
                    $n -= 9;
                }
            }
            $sum += $n;
            $alt = !$alt;
        }
        return $sum % 10 === 0;
    }
}
