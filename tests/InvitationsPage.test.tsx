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
  client,
  failingMutation,
  invitation,
  mutation,
  query,
} from './fixtures';

const hooks = {
  useMyInvitations: vi.fn(),
  useAcceptInvitation: vi.fn(),
  useDeclineInvitation: vi.fn(),
};
vi.mock('@sudobility/entity_client', () => ({
  useMyInvitations: (...a: unknown[]) => hooks.useMyInvitations(...a),
  useAcceptInvitation: (...a: unknown[]) => hooks.useAcceptInvitation(...a),
  useDeclineInvitation: (...a: unknown[]) => hooks.useDeclineInvitation(...a),
}));

import { InvitationsPage } from '../src/pages';

afterEach(cleanup);
beforeEach(() => {
  hooks.useMyInvitations.mockReturnValue(query([invitation()]));
  hooks.useAcceptInvitation.mockReturnValue(mutation());
  hooks.useDeclineInvitation.mockReturnValue(mutation());
});

describe('InvitationsPage', () => {
  it('shows the loading state while loading', () => {
    hooks.useMyInvitations.mockReturnValue(query([], { isLoading: true }));
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('Loading invitations...')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /accept/i })).toBeNull();
  });

  it('shows the error with its message, and retries', () => {
    const refetch = vi.fn();
    hooks.useMyInvitations.mockReturnValue(
      query([], { isError: true, error: new Error('Offline'), refetch })
    );
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('Failed to load invitations')).toBeTruthy();
    expect(screen.getByText('Offline')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry loading invitations' })
    );
    expect(refetch).toHaveBeenCalled();
  });

  it('shows the empty state', () => {
    hooks.useMyInvitations.mockReturnValue(query([]));
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('No invitations')).toBeTruthy();
    expect(screen.getByText('No pending invitations')).toBeTruthy();
  });

  it('renders an invitation with its organization and actions', () => {
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('Acme Corp')).toBeTruthy();
    expect(screen.getByRole('button', { name: /accept/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /decline/i })).toBeTruthy();
  });

  it('counts pending invitations and lists only those', () => {
    hooks.useMyInvitations.mockReturnValue(
      query([
        invitation(),
        invitation({
          id: 'inv2',
          token: 'tok2',
          entity: { id: 'o2', entitySlug: 'b', displayName: 'Beta' },
        }),
        invitation({
          id: 'inv3',
          token: 'tok3',
          status: 'declined',
          entity: { id: 'o3', entitySlug: 'c', displayName: 'Gamma' },
        }),
      ])
    );
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('You have 2 pending invitations')).toBeTruthy();
    expect(screen.queryByText('Gamma')).toBeNull();
  });

  it('uses the singular for one pending invitation', () => {
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('You have 1 pending invitation')).toBeTruthy();
  });

  it('treats a list of only answered invitations as empty', () => {
    hooks.useMyInvitations.mockReturnValue(
      query([invitation({ status: 'accepted' })])
    );
    render(<InvitationsPage client={client} />);
    expect(screen.getByText('No invitations')).toBeTruthy();
  });

  it('accepts an invitation and reports it', async () => {
    const accept = mutation();
    hooks.useAcceptInvitation.mockReturnValue(accept);
    const onInvitationAccepted = vi.fn();
    render(
      <InvitationsPage
        client={client}
        onInvitationAccepted={onInvitationAccepted}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /accept/i }));
    await waitFor(() =>
      expect(accept.mutateAsync).toHaveBeenCalledWith('tok1')
    );
    await waitFor(() => expect(onInvitationAccepted).toHaveBeenCalled());
  });

  it('shows the error when accepting fails, and does not report it', async () => {
    hooks.useAcceptInvitation.mockReturnValue(failingMutation('Expired'));
    const onInvitationAccepted = vi.fn();
    render(
      <InvitationsPage
        client={client}
        onInvitationAccepted={onInvitationAccepted}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /accept/i }));
    expect(await screen.findByText('Expired')).toBeTruthy();
    expect(onInvitationAccepted).not.toHaveBeenCalled();
  });

  it('confirms before declining, then declines', async () => {
    const decline = mutation();
    hooks.useDeclineInvitation.mockReturnValue(decline);
    render(<InvitationsPage client={client} />);
    fireEvent.click(screen.getByRole('button', { name: /decline/i }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        'Are you sure you want to decline the invitation to join Acme Corp? You will need a new invitation to join later.'
      )
    ).toBeTruthy();
    expect(decline.mutateAsync).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Decline' }));
    await waitFor(() =>
      expect(decline.mutateAsync).toHaveBeenCalledWith('tok1')
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the invitation when the decline is cancelled, or with Escape', () => {
    const decline = mutation();
    hooks.useDeclineInvitation.mockReturnValue(decline);
    render(<InvitationsPage client={client} />);
    fireEvent.click(screen.getByRole('button', { name: /decline/i }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Keep' })
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /decline/i }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(decline.mutateAsync).not.toHaveBeenCalled();
  });
});
