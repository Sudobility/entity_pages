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
  ada,
  bob,
  client,
  failingMutation,
  invitation,
  mutation,
  org,
  personal,
  query,
} from './fixtures';

const hooks = {
  useEntityMembers: vi.fn(),
  useUpdateMemberRole: vi.fn(),
  useRemoveMember: vi.fn(),
  useEntityInvitations: vi.fn(),
  useCreateInvitation: vi.fn(),
  useCancelInvitation: vi.fn(),
};
vi.mock('@sudobility/entity_client', () => ({
  useEntityMembers: (...a: unknown[]) => hooks.useEntityMembers(...a),
  useUpdateMemberRole: (...a: unknown[]) => hooks.useUpdateMemberRole(...a),
  useRemoveMember: (...a: unknown[]) => hooks.useRemoveMember(...a),
  useEntityInvitations: (...a: unknown[]) => hooks.useEntityInvitations(...a),
  useCreateInvitation: (...a: unknown[]) => hooks.useCreateInvitation(...a),
  useCancelInvitation: (...a: unknown[]) => hooks.useCancelInvitation(...a),
}));

import { MembersManagementPage } from '../src/pages';

const member = { ...org, userRole: 'member' };

afterEach(cleanup);
beforeEach(() => {
  hooks.useEntityMembers.mockReturnValue(query([ada, bob]));
  hooks.useUpdateMemberRole.mockReturnValue(mutation());
  hooks.useRemoveMember.mockReturnValue(mutation());
  hooks.useEntityInvitations.mockReturnValue(query([]));
  hooks.useCreateInvitation.mockReturnValue(mutation());
  hooks.useCancelInvitation.mockReturnValue(mutation());
});

/** Bob's role trigger (Ada is the current user, so has none), then a role. */
function changeBobTo(label: string) {
  fireEvent.click(
    screen.getByRole('button', { name: /member/i, expanded: false })
  );
  fireEvent.click(screen.getByRole('option', { name: new RegExp(label, 'i') }));
}

/** The header's Invite toggle (the form's submit is also named Invite). */
const inviteToggle = () => screen.getAllByRole('button', { name: 'Invite' })[0];
/** The invite form's submit button. */
const inviteSubmit = () => {
  const all = screen.getAllByRole('button', { name: 'Invite' });
  return all[all.length - 1];
};

function renderPage(entity: any = org) {
  return render(
    <MembersManagementPage client={client} entity={entity} currentUserId='u1' />
  );
}

describe('MembersManagementPage', () => {
  it('shows the loading state while members load', () => {
    hooks.useEntityMembers.mockReturnValue(query([], { isLoading: true }));
    renderPage();
    expect(screen.getByText('Loading members...')).toBeTruthy();
  });

  it('shows the error and retries', () => {
    const refetch = vi.fn();
    hooks.useEntityMembers.mockReturnValue(
      query([], { isError: true, error: new Error('Boom'), refetch })
    );
    renderPage();
    expect(screen.getByText('Failed to load members')).toBeTruthy();
    expect(screen.getByText('Boom')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry loading members' })
    );
    expect(refetch).toHaveBeenCalled();
  });

  it('shows the empty state, with the invite hint for an owner only', () => {
    hooks.useEntityMembers.mockReturnValue(query([]));
    const { unmount } = renderPage();
    expect(screen.getByText('No members yet')).toBeTruthy();
    expect(
      screen.getByText('Use the Invite button to add members.')
    ).toBeTruthy();
    unmount();
    renderPage(member);
    expect(
      screen.queryByText('Use the Invite button to add members.')
    ).toBeNull();
  });

  it('tells a personal workspace it has no members to manage', () => {
    renderPage(personal);
    expect(
      screen.getByText('Personal workspaces cannot have additional members.')
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Invite' })).toBeNull();
  });

  it('treats an entity without entityType as an organization', () => {
    const { entityType: _drop, ...slim } = org;
    renderPage(slim);
    expect(screen.getByText('Ada')).toBeTruthy();
  });

  it('shows the members and their count in the header', () => {
    renderPage();
    expect(screen.getByText('2 members in Acme Corp')).toBeTruthy();
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText('Bob')).toBeTruthy();
  });

  it('uses the singular for one member', () => {
    hooks.useEntityMembers.mockReturnValue(query([ada]));
    renderPage();
    expect(screen.getByText('1 member in Acme Corp')).toBeTruthy();
  });

  it('gives a non-owner no invite button and no remove controls', () => {
    renderPage(member);
    expect(screen.queryByRole('button', { name: 'Invite' })).toBeNull();
    expect(screen.queryByRole('button', { name: /remove/i })).toBeNull();
  });

  it('changes a role through the selector, by user id', async () => {
    const update = mutation();
    hooks.useUpdateMemberRole.mockReturnValue(update);
    renderPage();
    changeBobTo('Manager');
    await waitFor(() =>
      expect(update.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        memberId: 'u2',
        role: 'manager',
      })
    );
  });

  it('shows the error when a role change fails', async () => {
    hooks.useUpdateMemberRole.mockReturnValue(failingMutation('Not allowed'));
    renderPage();
    changeBobTo('Manager');
    expect(await screen.findByText('Not allowed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Not allowed')).toBeNull();
  });

  it('confirms before removing a member, then removes by user id', async () => {
    const remove = mutation();
    hooks.useRemoveMember.mockReturnValue(remove);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /remove/i }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        'Are you sure you want to remove Bob? They will lose access to this organization.'
      )
    ).toBeTruthy();
    expect(remove.mutateAsync).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    await waitFor(() =>
      expect(remove.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        memberId: 'u2',
      })
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the member when the removal is cancelled', () => {
    const remove = mutation();
    hooks.useRemoveMember.mockReturnValue(remove);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /remove/i }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' })
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(remove.mutateAsync).not.toHaveBeenCalled();
  });

  it('toggles the invite panel from the header', () => {
    renderPage();
    expect(screen.queryByText('Invite Member')).toBeNull();
    fireEvent.click(inviteToggle());
    expect(screen.getByText('Invite Member')).toBeTruthy();
    fireEvent.click(inviteToggle());
    expect(screen.queryByText('Invite Member')).toBeNull();
  });

  it('sends an invitation and collapses the panel', async () => {
    const create = mutation();
    hooks.useCreateInvitation.mockReturnValue(create);
    renderPage();
    fireEvent.click(inviteToggle());
    fireEvent.change(screen.getByPlaceholderText(/email/i), {
      target: { value: 'dan@example.com' },
    });
    fireEvent.click(inviteSubmit());
    await waitFor(() =>
      expect(create.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        request: expect.objectContaining({ email: 'dan@example.com' }),
      })
    );
    await waitFor(() => expect(screen.queryByText('Invite Member')).toBeNull());
  });

  it('keeps the panel open when the invite fails', async () => {
    hooks.useCreateInvitation.mockReturnValue(
      failingMutation('Already invited')
    );
    renderPage();
    fireEvent.click(inviteToggle());
    fireEvent.change(screen.getByPlaceholderText(/email/i), {
      target: { value: 'dan@example.com' },
    });
    fireEvent.click(inviteSubmit());
    await waitFor(() => expect(screen.getByText('Invite Member')).toBeTruthy());
  });

  it('lists pending invitations for an owner and cancels after confirming', async () => {
    const cancel = mutation();
    hooks.useCancelInvitation.mockReturnValue(cancel);
    hooks.useEntityInvitations.mockReturnValue(
      query([
        invitation(),
        invitation({
          id: 'inv2',
          email: 'old@example.com',
          status: 'accepted',
        }),
      ])
    );
    renderPage();
    expect(screen.getByText('Pending Invitations')).toBeTruthy();
    expect(screen.getByText('carol@example.com')).toBeTruthy();
    expect(screen.queryByText('old@example.com')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        'Cancel the invitation to carol@example.com? They will need a new invitation to join.'
      )
    ).toBeTruthy();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel Invitation' })
    );
    await waitFor(() =>
      expect(cancel.mutateAsync).toHaveBeenCalledWith({
        entitySlug: 'acme',
        invitationId: 'inv1',
      })
    );
  });

  it('hides pending invitations from a non-owner', () => {
    hooks.useEntityInvitations.mockReturnValue(query([invitation()]));
    renderPage(member);
    expect(screen.queryByText('Pending Invitations')).toBeNull();
  });
});
