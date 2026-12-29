import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  apiKey,
  client,
  failingMutation,
  mutation,
  org,
  query,
} from './fixtures';

const hooks = {
  useEntityApiKeys: vi.fn(),
  useCreateApiKey: vi.fn(),
  useUpdateApiKey: vi.fn(),
  useRevokeApiKey: vi.fn(),
};
vi.mock('@sudobility/entity_client', () => ({
  useEntityApiKeys: (...a: unknown[]) => hooks.useEntityApiKeys(...a),
  useCreateApiKey: (...a: unknown[]) => hooks.useCreateApiKey(...a),
  useUpdateApiKey: (...a: unknown[]) => hooks.useUpdateApiKey(...a),
  useRevokeApiKey: (...a: unknown[]) => hooks.useRevokeApiKey(...a),
}));

import { ApiKeysPage } from '../src/pages';

const member = { ...org, userRole: 'member' };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
beforeEach(() => {
  hooks.useEntityApiKeys.mockReturnValue(query([apiKey()]));
  hooks.useCreateApiKey.mockReturnValue(mutation({ key: 'sk_abc_secret' }));
  hooks.useUpdateApiKey.mockReturnValue(mutation());
  hooks.useRevokeApiKey.mockReturnValue(mutation());
});

describe('ApiKeysPage', () => {
  it("lists an entity's keys with their display prefix and status", () => {
    render(<ApiKeysPage client={client} entity={org} />);
    expect(screen.getByText('1 key for Acme Corp')).toBeTruthy();
    expect(screen.getByText('CI deploy')).toBeTruthy();
    expect(screen.getByText('sk_abc...')).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();
    expect(screen.getByText(/last used Never/)).toBeTruthy();
  });

  it('shows the loading state while loading', () => {
    hooks.useEntityApiKeys.mockReturnValue(query([], { isLoading: true }));
    render(<ApiKeysPage client={client} entity={org} />);
    expect(screen.getByText('Loading API keys...')).toBeTruthy();
  });

  it('creates a key and reveals the secret exactly once', async () => {
    const create = mutation({ key: 'sk_abc_secret' });
    hooks.useCreateApiKey.mockReturnValue(create);
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    fireEvent.change(screen.getByLabelText('Key name'), {
      target: { value: '  Deploy  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Key' }));
    await waitFor(() =>
      expect(create.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        request: { key_name: 'Deploy' },
      })
    );
    expect(await screen.findByText('sk_abc_secret')).toBeTruthy();
    expect(screen.queryByLabelText('Key name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('sk_abc_secret')).toBeNull();
  });

  it('creates with Enter in the name field', async () => {
    const create = mutation({ key: 's' });
    hooks.useCreateApiKey.mockReturnValue(create);
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    const name = screen.getByLabelText('Key name');
    fireEvent.change(name, { target: { value: 'CLI' } });
    fireEvent.keyDown(name, { key: 'Enter' });
    await waitFor(() => expect(create.mutateAsync).toHaveBeenCalled());
  });

  it('copies the new key where there is a clipboard', async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    fireEvent.change(screen.getByLabelText('Key name'), {
      target: { value: 'Deploy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Key' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copy' }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('sk_abc_secret')
    );
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy();
  });

  it('offers the share sheet where there is no clipboard', async () => {
    const share = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, share });
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    fireEvent.change(screen.getByLabelText('Key name'), {
      target: { value: 'Deploy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Key' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Share' }));
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({ text: 'sk_abc_secret' })
      )
    );
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
  });

  it('offers neither without a clipboard or share sheet', async () => {
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    fireEvent.change(screen.getByLabelText('Key name'), {
      target: { value: 'Deploy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Key' }));
    expect(await screen.findByText('sk_abc_secret')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
  });

  it('keeps the panel open and shows the error when creating fails', async () => {
    hooks.useCreateApiKey.mockReturnValue(failingMutation('Quota reached'));
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    fireEvent.change(screen.getByLabelText('Key name'), {
      target: { value: 'Deploy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Key' }));
    expect(await screen.findByText('Quota reached')).toBeTruthy();
    expect(screen.getByLabelText('Key name')).toBeTruthy();
  });

  it('does not submit an empty key name', () => {
    const create = mutation();
    hooks.useCreateApiKey.mockReturnValue(create);
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Key' }));
    const button = screen.getByRole('button', { name: 'Create Key' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(screen.getByLabelText('Key name'), { key: 'Enter' });
    expect(create.mutateAsync).not.toHaveBeenCalled();
  });

  it('toggles a key between active and inactive', async () => {
    const update = mutation();
    hooks.useUpdateApiKey.mockReturnValue(update);
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    await waitFor(() =>
      expect(update.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        keyId: 'k1',
        request: { is_active: false },
      })
    );
  });

  it('revokes a key only after confirmation', async () => {
    const revoke = mutation();
    hooks.useRevokeApiKey.mockReturnValue(revoke);
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'Revoke CI deploy' }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        'Revoke "CI deploy"? Any integration using it will stop working immediately.'
      )
    ).toBeTruthy();
    expect(revoke.mutateAsync).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Revoke' }));
    await waitFor(() =>
      expect(revoke.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        keyId: 'k1',
      })
    );
  });

  it('shows the error when revoking fails', async () => {
    hooks.useRevokeApiKey.mockReturnValue(failingMutation('Gone'));
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(screen.getByRole('button', { name: 'Revoke CI deploy' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Revoke' })
    );
    expect(await screen.findByText('Gone')).toBeTruthy();
  });

  it('hides every write control from a read-only member', () => {
    render(<ApiKeysPage client={client} entity={member} />);
    expect(screen.queryByRole('button', { name: 'New Key' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Revoke/ })).toBeNull();
  });

  it('tells a read-only member why the list is empty', () => {
    hooks.useEntityApiKeys.mockReturnValue(query([]));
    render(<ApiKeysPage client={client} entity={member} />);
    expect(screen.getByText('No API keys yet.')).toBeTruthy();
    expect(
      screen.getByText('You need Manager or Owner access to create API keys.')
    ).toBeTruthy();
  });

  it('offers a retry when the list fails to load', () => {
    const refetch = vi.fn();
    hooks.useEntityApiKeys.mockReturnValue(
      query([], { isError: true, error: new Error('x'), refetch })
    );
    render(<ApiKeysPage client={client} entity={org} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry loading API keys' })
    );
    expect(refetch).toHaveBeenCalled();
  });
});
