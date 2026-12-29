import { vi } from 'vitest';

export const client = {} as any;

/** A query result as react-query returns it. */
export function query<T>(data: T, over: Record<string, unknown> = {}) {
  return {
    data,
    isLoading: false,
    isError: false,
    error: null,
    isRefetching: false,
    refetch: vi.fn(),
    ...over,
  };
}

/** A mutation whose mutateAsync resolves to `value`. */
export function mutation(value: unknown = undefined) {
  return { mutateAsync: vi.fn(async () => value), isPending: false };
}

/** A mutation whose mutateAsync rejects with `message`. */
export function failingMutation(message: string) {
  return {
    mutateAsync: vi.fn(async () => {
      throw new Error(message);
    }),
    isPending: false,
  };
}

const base = {
  description: null,
  avatarUrl: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

export const personal = {
  ...base,
  id: 'personal-1',
  entitySlug: 'personal-slug',
  entityType: 'personal',
  displayName: 'My Workspace',
  userRole: 'owner',
} as any;

export const org = {
  ...base,
  id: 'org-1',
  entitySlug: 'acme',
  entityType: 'organization',
  displayName: 'Acme Corp',
  description: 'A test organization',
  userRole: 'owner',
} as any;

export const ada = {
  id: 'm1',
  entityId: 'org-1',
  userId: 'u1',
  role: 'owner',
  joinedAt: '2024-01-01T00:00:00Z',
  user: { id: 'u1', email: 'ada@example.com', displayName: 'Ada' },
} as any;

export const bob = {
  id: 'm2',
  entityId: 'org-1',
  userId: 'u2',
  role: 'member',
  joinedAt: '2024-01-01T00:00:00Z',
  user: { id: 'u2', email: 'bob@example.com', displayName: 'Bob' },
} as any;

export function invitation(over: Record<string, unknown> = {}) {
  return {
    id: 'inv1',
    entityId: 'org-1',
    email: 'carol@example.com',
    role: 'member',
    status: 'pending',
    invitedByUserId: 'u1',
    token: 'tok1',
    expiresAt: '2099-01-01T00:00:00Z',
    acceptedAt: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    entity: { id: 'org-1', entitySlug: 'acme', displayName: 'Acme Corp' },
    ...over,
  } as any;
}

export function apiKey(over: Record<string, unknown> = {}) {
  return {
    id: 'k1',
    entityId: 'org-1',
    keyName: 'CI deploy',
    keyPrefix: 'sk_abc',
    isActive: true,
    lastUsedAt: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...over,
  } as any;
}
