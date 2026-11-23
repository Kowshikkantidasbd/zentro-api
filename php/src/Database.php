<?php

declare(strict_types=1);

namespace DigitalShop\Backend;

final class Database
{
    private string $storageDir;
    private ?object $mongoDb = null;

    public function __construct()
    {
        $this->storageDir = sys_get_temp_dir() . '/digital_shop_php_store';
        if (!is_dir($this->storageDir)) {
            @mkdir($this->storageDir, 0775, true);
        }

        $uri = getenv('MONGODB_URI') ?: '';
        $dbName = getenv('MONGODB_DB_NAME') ?: 'digital_shop_tm';

        if ($uri !== '' && class_exists(\MongoDB\Client::class)) {
            try {
                $client = new \MongoDB\Client($uri);
                $this->mongoDb = $client->selectDatabase($dbName);
            } catch (\Throwable $e) {
                $this->mongoDb = null;
            }
        }
    }

    public function isMongoConnected(): bool
    {
        return $this->mongoDb !== null;
    }

    public function saveDocument(string $collection, string $id, array $data): bool
    {
        $payload = array_merge($data, ['id' => $id, 'updatedAt' => gmdate('c')]);

        if ($this->mongoDb !== null) {
            try {
                $this->mongoDb->selectCollection($collection)->updateOne(
                    ['_id' => $id],
                    ['$set' => array_merge($payload, ['_id' => $id])],
                    ['upsert' => true]
                );
            } catch (\Throwable $e) {
                // Fall through to local atomic file store
            }
        }

        $file = $this->collectionPath($collection);
        $records = $this->readLocalCollection($file);
        $records[$id] = $payload;
        return file_put_contents($file, json_encode($records, JSON_PRETTY_PRINT), LOCK_EX) !== false;
    }

    public function findById(string $collection, string $id): ?array
    {
        if ($this->mongoDb !== null) {
            try {
                $doc = $this->mongoDb->selectCollection($collection)->findOne(['_id' => $id]);
                if ($doc !== null) {
                    return json_decode(json_encode($doc), true);
                }
            } catch (\Throwable $e) {
                // Fallback
            }
        }

        $records = $this->readLocalCollection($this->collectionPath($collection));
        return $records[$id] ?? null;
    }

    public function findOneByField(string $collection, string $field, string $value): ?array
    {
        if ($this->mongoDb !== null) {
            try {
                $doc = $this->mongoDb->selectCollection($collection)->findOne([$field => $value]);
                if ($doc !== null) {
                    return json_decode(json_encode($doc), true);
                }
            } catch (\Throwable $e) {
                // Fallback
            }
        }

        $records = $this->readLocalCollection($this->collectionPath($collection));
        foreach ($records as $item) {
            if (($item[$field] ?? null) === $value) {
                return $item;
            }
        }
        return null;
    }

    private function collectionPath(string $collection): string
    {
        $safe = preg_replace('/[^a-zA-Z0-9_-]/', '_', $collection);
        return $this->storageDir . '/' . $safe . '.json';
    }

    private function readLocalCollection(string $path): array
    {
        if (!file_exists($path)) {
            return [];
        }
        $raw = file_get_contents($path);
        $decoded = json_decode($raw ?: '{}', true);
        return is_array($decoded) ? $decoded : [];
    }
}
