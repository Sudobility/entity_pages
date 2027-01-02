import { describe, expect, it } from 'vitest';

import { checkoutEntity } from '../src';

const personal = { id: 'ent-1', entitySlug: 'personal1' };
const team = { id: 'ent-2', entitySlug: 'team2' };

describe('checkoutEntity', () => {
  it('is the workspace the link names when the user belongs to it', () => {
    expect(checkoutEntity('ent-2', [personal, team], personal)).toBe(team);
  });

  it('is none for a workspace the user does not belong to, not the current one', () => {
    expect(checkoutEntity('ent-9', [personal, team], personal)).toBeNull();
  });

  it('does not take a slug for an id', () => {
    expect(checkoutEntity('team2', [personal, team], personal)).toBeNull();
  });

  it('is the current workspace when the link names none', () => {
    expect(checkoutEntity(undefined, [personal, team], team)).toBe(team);
    expect(checkoutEntity(undefined, [], null)).toBeNull();
  });
});
