/**
 * @fileoverview Invitations Page
 * @description The invitations the signed-in user has received and not yet
 * answered, each with Accept and Decline. Declining is confirmed first.
 *
 * Renders full-size; on React Native the page scrolls itself (pull to
 * refresh) and takes the host's safe-area scroll insets as
 * `contentContainerStyle`.
 */

import { useState } from 'react';
import { Column, ContentLayout } from '@sudobility/ui/components';
import { InvitationList } from '@sudobility/ui/components/entity';
import {
  useMyInvitations,
  useAcceptInvitation,
  useDeclineInvitation,
  type EntityClient,
} from '@sudobility/entity_client';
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

export interface InvitationsPageProps {
  /** Entity API client */
  client: EntityClient;
  /** Callback when an invitation is accepted */
  onInvitationAccepted?: () => void;
  /**
   * Style of the scroll content (a plain style object), e.g. the host's
   * safe-area scroll insets on React Native. On web it styles the content
   * region, which scrolls with the page's parent.
   */
  contentContainerStyle?: ContentContainerStyle;
}

/**
 * Page for viewing and responding to pending invitations.
 */
export function InvitationsPage({
  client,
  onInvitationAccepted,
  contentContainerStyle,
}: InvitationsPageProps) {
  const {
    data: invitations = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useMyInvitations(client);
  const acceptInvitation = useAcceptInvitation(client);
  const declineInvitation = useDeclineInvitation(client);

  const [declineTarget, setDeclineTarget] = useState<{
    token: string;
    entityName: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleAccept = async (token: string) => {
    setActionError(null);
    try {
      await acceptInvitation.mutateAsync(token);
      onInvitationAccepted?.();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to accept invitation');
    }
  };

  const handleDecline = (token: string) => {
    const invitation = invitations.find(inv => inv.token === token);
    const entityName = invitation?.entity?.displayName || 'this organization';
    setDeclineTarget({ token, entityName });
  };

  const handleConfirmDecline = async () => {
    if (!declineTarget) return;
    const { token } = declineTarget;
    setDeclineTarget(null);
    setActionError(null);
    try {
      await declineInvitation.mutateAsync(token);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to decline invitation');
    }
  };

  const pendingInvitations = invitations.filter(
    inv => inv.status === 'pending'
  );
  const pendingCount = pendingInvitations.length;

  return (
    <>
      <ConfirmDialog
        open={!!declineTarget}
        title='Decline Invitation'
        message={`Are you sure you want to decline the invitation to join ${declineTarget?.entityName ?? 'this organization'}? You will need a new invitation to join later.`}
        confirmLabel='Decline'
        cancelLabel='Keep'
        onConfirm={() => void handleConfirmDecline()}
        onCancel={() => setDeclineTarget(null)}
      />

      <ContentLayout
        className='bg-background'
        header={
          <PageHeader
            title='Invitations'
            subtitle={
              pendingCount > 0
                ? `You have ${pendingCount} pending invitation${pendingCount > 1 ? 's' : ''}`
                : 'No pending invitations'
            }
          />
        }
        contentContainerStyle={contentContainerStyle}
        onRefresh={() => void refetch()}
        refreshing={!!isRefetching && !isLoading}
      >
        <Column spacing='none' className='p-4'>
          <ActionError
            message={actionError}
            onDismiss={() => setActionError(null)}
          />

          {isError && (
            <ErrorPanel
              title='Failed to load invitations'
              message={
                (error as Error)?.message || 'An unexpected error occurred'
              }
              retryLabel='Retry loading invitations'
              onRetry={() => void refetch()}
            />
          )}

          {isLoading && <ListSkeleton rows={2} label='Loading invitations' />}

          {!isLoading &&
            !isError &&
            (pendingCount === 0 ? (
              <EmptyPanel>
                <MutedText size='lg'>No invitations</MutedText>
                <MutedText size='sm'>
                  {"You don't have any pending invitations"}
                </MutedText>
              </EmptyPanel>
            ) : (
              <InvitationList
                invitations={pendingInvitations}
                mode='user'
                onAccept={token => void handleAccept(token)}
                onDecline={handleDecline}
                disabled={
                  acceptInvitation.isPending || declineInvitation.isPending
                }
                emptyMessage="You don't have any pending invitations"
              />
            ))}
        </Column>
      </ContentLayout>
    </>
  );
}
