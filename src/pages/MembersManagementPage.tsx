/**
 * @fileoverview Members Management Page
 * @description An entity's members, under a header carrying the title and
 * an "Invite" button that opens an "Invite Member" panel under the header
 * without leaving the page. An owner also sees the invitations still pending
 * for this entity, and can cancel them.
 *
 * Destructive actions are confirmed in a dialog; a failed action shows an
 * error above the list. Renders full-size; on React Native the page scrolls
 * itself and takes the host's safe-area scroll insets as
 * `contentContainerStyle`.
 */

import { useState } from 'react';
import {
  Button,
  Column,
  ContentLayout,
  Heading,
} from '@sudobility/ui/components';
import {
  InvitationForm,
  InvitationList,
  MemberList,
} from '@sudobility/ui/components/entity';
import {
  useEntityMembers,
  useUpdateMemberRole,
  useRemoveMember,
  useEntityInvitations,
  useCreateInvitation,
  useCancelInvitation,
  type EntityClient,
} from '@sudobility/entity_client';
import type {
  EntityRole,
  EntityWithRole,
  InviteMemberRequest,
} from '@sudobility/types';
import {
  ActionError,
  ConfirmDialog,
  EmptyPanel,
  ErrorPanel,
  ListSkeleton,
  MutedText,
  PageHeader,
  type ContentContainerStyle,
} from '../components';

export interface MembersManagementPageProps {
  /** Entity API client */
  client: EntityClient;
  /**
   * Entity to manage. A navigator that carries only the fields it needs may
   * pass that subset; with no `entityType` the entity is treated as an
   * organization.
   */
  entity: Pick<EntityWithRole, 'id' | 'entitySlug' | 'displayName'> & {
    userRole: EntityRole | string;
    entityType?: EntityWithRole['entityType'] | string;
  };
  /** Current user's ID */
  currentUserId: string;
  /**
   * Style of the scroll content (a plain style object), e.g. the host's
   * safe-area scroll insets on React Native. On web it styles the content
   * region, which scrolls with the page's parent.
   */
  contentContainerStyle?: ContentContainerStyle;
}

type Pending =
  | { kind: 'remove'; id: string; label: string }
  | { kind: 'cancel'; id: string; label: string };

/**
 * Page for managing an entity's members.
 */
export function MembersManagementPage({
  client,
  entity,
  currentUserId,
  contentContainerStyle,
}: MembersManagementPageProps) {
  const canManage = entity.userRole === 'owner';
  const isPersonal = entity.entityType === 'personal';

  /** Whether the "Invite Member" panel under the header is expanded. */
  const [inviteOpen, setInviteOpen] = useState(false);
  /** The destructive action waiting for confirmation. */
  const [pending, setPending] = useState<Pending | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: members = [],
    isLoading: membersLoading,
    isError: membersError,
    error: membersErrorObj,
    refetch: refetchMembers,
    isRefetching: membersRefetching,
  } = useEntityMembers(client, entity.entitySlug);
  const updateRole = useUpdateMemberRole(client);
  const removeMember = useRemoveMember(client);

  const { data: invitations = [], refetch: refetchInvitations } =
    useEntityInvitations(client, entity.entitySlug);
  const createInvitation = useCreateInvitation(client);
  const cancelInvitation = useCancelInvitation(client);

  const pendingInvitations = invitations.filter(
    inv => inv.status === 'pending'
  );

  // Member mutations take the member's user id, which MemberList passes.
  const handleRoleChange = async (userId: string, role: EntityRole) => {
    setActionError(null);
    try {
      await updateRole.mutateAsync({
        entitySlug: entity.entitySlug,
        memberId: userId,
        role,
      });
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update role');
    }
  };

  const handleRemoveMember = (userId: string) => {
    const member = members.find(m => m.userId === userId);
    const label =
      member?.user?.displayName || member?.user?.email || 'this member';
    setPending({ kind: 'remove', id: userId, label });
  };

  const handleCancelInvitation = (invitationId: string) => {
    const invitation = invitations.find(inv => inv.id === invitationId);
    setPending({
      kind: 'cancel',
      id: invitationId,
      label: invitation?.email || 'this person',
    });
  };

  const handleConfirm = async () => {
    if (!pending) return;
    const action = pending;
    setPending(null);
    setActionError(null);
    try {
      if (action.kind === 'remove') {
        await removeMember.mutateAsync({
          entitySlug: entity.entitySlug,
          memberId: action.id,
        });
      } else {
        await cancelInvitation.mutateAsync({
          entitySlug: entity.entitySlug,
          invitationId: action.id,
        });
      }
    } catch (err: any) {
      setActionError(
        err?.message ||
          (action.kind === 'remove'
            ? 'Failed to remove member'
            : 'Failed to cancel invitation')
      );
    }
  };

  const handleInvite = async (request: InviteMemberRequest) => {
    await createInvitation.mutateAsync({
      entitySlug: entity.entitySlug,
      request,
    });
    // Collapse the panel only after a successful invite; on error the form
    // stays open so the user can correct and retry.
    setInviteOpen(false);
  };

  // Personal entities don't have members to manage.
  if (isPersonal) {
    return (
      <ContentLayout
        className='bg-background'
        header={<PageHeader title='Members' />}
        contentContainerStyle={contentContainerStyle}
      >
        <Column spacing='sm' align='center' className='px-4 py-12'>
          <MutedText>
            Personal workspaces cannot have additional members.
          </MutedText>
          <MutedText>
            Create an organization to collaborate with others.
          </MutedText>
        </Column>
      </ContentLayout>
    );
  }

  return (
    <>
      <ConfirmDialog
        open={!!pending}
        title={
          pending?.kind === 'cancel' ? 'Cancel Invitation' : 'Remove Member'
        }
        message={
          pending?.kind === 'cancel'
            ? `Cancel the invitation to ${pending.label}? They will need a new invitation to join.`
            : `Are you sure you want to remove ${pending?.label ?? 'this member'}? They will lose access to this organization.`
        }
        confirmLabel={
          pending?.kind === 'cancel' ? 'Cancel Invitation' : 'Remove'
        }
        cancelLabel={pending?.kind === 'cancel' ? 'Keep' : 'Cancel'}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setPending(null)}
      />

      <ContentLayout
        className='bg-background'
        header={
          <PageHeader
            title='Members'
            subtitle={`${members.length} member${members.length === 1 ? '' : 's'} in ${entity.displayName}`}
            action={
              canManage ? (
                <Button
                  variant='primary'
                  size='sm'
                  onClick={() => setInviteOpen(open => !open)}
                >
                  Invite
                </Button>
              ) : undefined
            }
          >
            {canManage && inviteOpen ? (
              <Column spacing='sm' className='border-t border-border px-4 py-3'>
                <Heading level={2} size='base' weight='semibold'>
                  Invite Member
                </Heading>
                <InvitationForm
                  onSubmit={handleInvite}
                  isSubmitting={createInvitation.isPending}
                />
              </Column>
            ) : null}
          </PageHeader>
        }
        contentContainerStyle={contentContainerStyle}
        onRefresh={() => {
          void refetchMembers();
          void refetchInvitations();
        }}
        refreshing={!!membersRefetching && !membersLoading}
      >
        <Column spacing='none' className='p-4'>
          <ActionError
            message={actionError}
            onDismiss={() => setActionError(null)}
          />

          {membersError ? (
            <ErrorPanel
              title='Failed to load members'
              message={
                (membersErrorObj as Error)?.message ||
                'An unexpected error occurred'
              }
              retryLabel='Retry loading members'
              onRetry={() => void refetchMembers()}
            />
          ) : membersLoading ? (
            <ListSkeleton rows={3} label='Loading members' />
          ) : members.length === 0 ? (
            <EmptyPanel>
              <MutedText>No members yet</MutedText>
              {canManage ? (
                <MutedText size='sm'>
                  Use the Invite button to add members.
                </MutedText>
              ) : null}
            </EmptyPanel>
          ) : (
            <MemberList
              members={members}
              currentUserId={currentUserId}
              canManage={canManage}
              onRoleChange={(userId, role) =>
                void handleRoleChange(userId, role)
              }
              onRemove={handleRemoveMember}
            />
          )}

          {canManage && pendingInvitations.length > 0 ? (
            <Column spacing='sm' className='mt-6'>
              <Heading level={2} size='lg' weight='semibold'>
                Pending Invitations
              </Heading>
              <InvitationList
                invitations={pendingInvitations}
                mode='admin'
                onCancel={handleCancelInvitation}
                disabled={cancelInvitation.isPending}
              />
            </Column>
          ) : null}
        </Column>
      </ContentLayout>
    </>
  );
}
