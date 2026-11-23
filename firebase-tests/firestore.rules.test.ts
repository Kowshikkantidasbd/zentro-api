/**
 * Firestore Security Rules Verification Suite (Phase 0 / Phase 5)
 * Verifies that all 12 "Dirty Dozen" adversarial payloads defined in security_spec.md
 * are rejected with PERMISSION_DENIED, while valid owner/admin operations succeed.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

const SERVER_TIME_TOKEN = '__SERVER_TIMESTAMP__';

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on /users/{userId}',
    operation: 'get',
    path: '/users/user_1',
    auth: null,
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Cross-user PII leak (non-owner get)',
    operation: 'get',
    path: '/users/victim_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Blanket collection list scraping by standard user',
    operation: 'list',
    path: '/users',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Self-assigned admin role on profile creation',
    operation: 'create',
    path: '/users/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      name: 'Attacker',
      email: 'attacker@example.com',
      avatar: 'https://example.com/a.png',
      provider: 'google',
      role: 'admin',
      createdAt: SERVER_TIME_TOKEN,
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Shadow / ghost field injection on create',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'u1@example.com', email_verified: true },
    payload: {
      uid: 'user_1',
      name: 'Alice',
      email: 'u1@example.com',
      avatar: 'https://example.com/a.png',
      provider: 'google',
      role: 'user',
      isVerified: true,
      createdAt: SERVER_TIME_TOKEN,
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Identity spoofing (uid field mismatch)',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'u1@example.com', email_verified: true },
    payload: {
      uid: 'victim_uid',
      name: 'Spoofer',
      email: 'u1@example.com',
      avatar: '',
      provider: 'google',
      role: 'user',
      createdAt: SERVER_TIME_TOKEN,
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Admin email spoofing without email_verified == true',
    operation: 'get',
    path: '/users/victim_uid',
    auth: { uid: 'spoof_uid', email: 'kowshikkantidas@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Role privilege escalation on profile update',
    operation: 'update',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'u1@example.com', email_verified: true },
    payload: {
      role: 'admin',
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Immutable createdAt field modification on update',
    operation: 'update',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'u1@example.com', email_verified: true },
    payload: {
      name: 'Alice Updated',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Value poisoning with oversized name (>120 chars)',
    operation: 'update',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'u1@example.com', email_verified: true },
    payload: {
      name: 'A'.repeat(250),
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'ID poisoning with illegal document ID characters',
    operation: 'create',
    path: '/users/bad$id!@#',
    auth: { uid: 'bad$id!@#', email: 'u@example.com', email_verified: true },
    payload: {
      uid: 'bad$id!@#',
      name: 'Bad Id',
      email: 'u@example.com',
      avatar: '',
      provider: 'google',
      role: 'user',
      createdAt: SERVER_TIME_TOKEN,
      updatedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Unauthorized write to /admins/{adminId}',
    operation: 'create',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      email: 'attacker@example.com',
      grantedAt: SERVER_TIME_TOKEN
    },
    expected: 'PERMISSION_DENIED'
  }
];
