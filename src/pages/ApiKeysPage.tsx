/**
 * @fileoverview API Keys Management Page
 * @description An entity's API keys.
 *
 * Keys authenticate a caller as the entity itself -- CI jobs, scripts, and
 * service integrations that should outlive any individual member. The server
 * stores only a hash, so a newly created key's secret is shown once in a
 * one-time reveal panel and is unrecoverable afterwards.
 *
 * Write actions are gated on `canManageApiKeys`; members with read-only access
 * see the list without controls. Renders full-size; on React Native the page
 * scrolls itself and takes the host's safe-area scroll insets as
 * `contentContainerStyle`.
 */

import { useState } from 'react';
import {
  Badge,
  Button,
  Column,
  ContentLayout,
  Heading,
  Input,
  Row,
  Text,
  canCopyText,
  canShare,
  copyText,
  shareContent,
} from '@sudobility/ui/components';
import {
  useEntityApiKeys,
  useCreateApiKey,
  useUpdateApiKey,
  useRevokeApiKey,
  type EntityClient,
  type EntityApiKey,
} from '@sudobility/entity_client';
import { getPermissionsForRole, type EntityWithRole } from '@sudobility/types';
import {
  ActionError,
  ConfirmDialog,
  ErrorPanel,
  ListSkeleton,
  MutedText,
  PageHeader,
  type ContentContainerStyle,
} from '../components';

export interface ApiKeysPageProps {
  /** Entity API client */
  client: EntityClient;
  /** Entity whose keys are managed */
  entity: EntityWithRole;
  /**
   * Style of the scroll content (a plain style object), e.g. the host's
   * safe-area scroll insets on React Native. On web it styles the content
   * region, which scrolls with the page's parent.
   */
  contentContainerStyle?: ContentContainerStyle;
}

/** Format a timestamp for display, tolerating nulls. */
function formatDate(value: string | null): string {
  if (!value) return 'Never';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Never' : date.toLocaleDateString();
}

const mono = 'font-mono';

/**
 * One-time reveal of a newly created key. The secret is never retrievable
 * again, so the panel stays until dismissed. Copy where there is a
 * clipboard; otherwise the share sheet where there is one (React Native's
 * text is not selectable, so the key could not be copied by hand).
 */
function SecretReveal({
  secret,
  onDismiss,
}: {
  secret: string;
  onDismiss: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await copyText(secret);
      setCopied(true);
    } catch {
      // Clipboard denied: the key stays on screen, so this is not fatal.
    }
  };

  return (
    <Column
      spacing='sm'
      className='mb-4 rounded-lg border border-primary/50 bg-primary/5 p-4'
    >
      <Heading level={3} size='base' weight='semibold'>
        Copy your new API key
      </Heading>
      <Text size='xs' color='muted'>
        This is the only time the key is shown. Store it somewhere safe -- it
        cannot be retrieved again.
      </Text>
      <Text
        size='sm'
        className={`${mono} break-all rounded bg-muted px-3 py-2 text-foreground`}
      >
        {secret}
      </Text>
      <Row spacing='sm'>
        {canCopyText() ? (
          <Button variant='primary' size='sm' onClick={() => void handleCopy()}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
        ) : canShare() ? (
          <Button
            variant='primary'
            size='sm'
            onClick={() =>
              void shareContent({ message: secret }).catch(() => {})
            }
          >
            Share
          </Button>
        ) : null}
        <Button variant='outline' size='sm' onClick={onDismiss}>
          Done
        </Button>
      </Row>
    </Column>
  );
}

/** A single API key row. */
function ApiKeyRow({
  apiKey,
  canManage,
  onToggleActive,
  onRevoke,
}: {
  apiKey: EntityApiKey;
  canManage: boolean;
  onToggleActive: (apiKey: EntityApiKey) => void;
  onRevoke: (apiKey: EntityApiKey) => void;
}) {
  return (
    <Column
      spacing='xs'
      className='rounded-lg border border-border bg-background p-4'
    >
      <Row spacing='sm' align='center'>
        <Text weight='medium' className='truncate'>
          {apiKey.keyName}
        </Text>
        <Badge variant={apiKey.isActive ? 'primary' : 'default'} size='sm'>
          {apiKey.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </Row>
      <Text size='xs' color='muted' className={`${mono} truncate`}>
        {`${apiKey.keyPrefix}...`}
      </Text>
      <Text size='xs' color='muted'>
        {`Created ${formatDate(apiKey.createdAt)} - last used ${formatDate(apiKey.lastUsedAt)}`}
      </Text>

      {canManage && (
        <Row spacing='sm' align='center' className='mt-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onToggleActive(apiKey)}
          >
            {apiKey.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Button
            variant='destructive-outline'
            size='sm'
            aria-label={`Revoke ${apiKey.keyName}`}
            onClick={() => onRevoke(apiKey)}
          >
            Revoke
          </Button>
        </Row>
      )}
    </Column>
  );
}

/**
 * Page for managing an entity's API keys.
 */
export function ApiKeysPage({
  client,
  entity,
  contentContainerStyle,
}: ApiKeysPageProps) {
  const permissions = getPermissionsForRole(entity.userRole);
  const canManage = permissions.canManageApiKeys;

  /** Whether the "New Key" panel under the header is expanded. */
  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  /** Plaintext secret from the most recent create, shown once. */
  const [newSecret, setNewSecret] = useState<string | null>(null);
  /** Pending revoke confirmation. */
  const [revokeTarget, setRevokeTarget] = useState<EntityApiKey | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: apiKeys = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useEntityApiKeys(client, entity.entitySlug);

  const createKey = useCreateApiKey(client);
  const updateKey = useUpdateApiKey(client);
  const revokeKey = useRevokeApiKey(client);
  const cannotCreate = !keyName.trim() || createKey.isPending;

  const handleCreate = async () => {
    const name = keyName.trim();
    if (!name || createKey.isPending) return;
    setActionError(null);
    try {
      const created = await createKey.mutateAsync({
        entitySlug: entity.entitySlug,
        request: { key_name: name },
      });
      // Collapse the panel only after a successful create; on error the form
      // stays open so the user can correct and retry.
      setNewSecret(created.key);
      setKeyName('');
      setCreateOpen(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to create API key');
    }
  };

  const handleToggleActive = async (apiKey: EntityApiKey) => {
    setActionError(null);
    try {
      await updateKey.mutateAsync({
        entitySlug: entity.entitySlug,
        keyId: apiKey.id,
        request: { is_active: !apiKey.isActive },
      });
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update API key');
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    const target = revokeTarget;
    setRevokeTarget(null);
    setActionError(null);
    try {
      await revokeKey.mutateAsync({
        entitySlug: entity.entitySlug,
        keyId: target.id,
      });
    } catch (err: any) {
      setActionError(err?.message || 'Failed to revoke API key');
    }
  };

  return (
    <>
      <ConfirmDialog
        open={!!revokeTarget}
        title='Revoke API Key'
        message={`Revoke "${revokeTarget?.keyName ?? ''}"? Any integration using it will stop working immediately.`}
        confirmLabel='Revoke'
        onConfirm={() => void handleConfirmRevoke()}
        onCancel={() => setRevokeTarget(null)}
      />

      <ContentLayout
        className='bg-background'
        header={
          <PageHeader
            title='API Keys'
            subtitle={`${apiKeys.length} key${apiKeys.length === 1 ? '' : 's'} for ${entity.displayName}`}
            action={
              canManage ? (
                <Button
                  variant='primary'
                  size='sm'
                  onClick={() => setCreateOpen(open => !open)}
                >
                  New Key
                </Button>
              ) : undefined
            }
          >
            {canManage && createOpen ? (
              <Column spacing='sm' className='border-t border-border px-4 py-3'>
                <Text size='sm' weight='semibold'>
                  Key name
                </Text>
                <Input
                  value={keyName}
                  onChange={e => setKeyName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') void handleCreate();
                  }}
                  placeholder='e.g. CI deploy'
                  maxLength={255}
                  aria-label='Key name'
                  autoFocus
                />
                <Row spacing='sm'>
                  <Button
                    variant='primary'
                    size='sm'
                    disabled={cannotCreate}
                    onClick={() => void handleCreate()}
                  >
                    {createKey.isPending ? 'Creating...' : 'Create Key'}
                  </Button>
                </Row>
              </Column>
            ) : null}
          </PageHeader>
        }
        contentContainerStyle={contentContainerStyle}
        onRefresh={() => void refetch()}
        refreshing={!!isRefetching && !isLoading}
      >
        <Column spacing='none' className='p-4'>
          {newSecret && (
            <SecretReveal
              secret={newSecret}
              onDismiss={() => setNewSecret(null)}
            />
          )}

          <ActionError
            message={actionError}
            onDismiss={() => setActionError(null)}
          />

          {isError ? (
            <ErrorPanel
              title='Failed to load API keys'
              message={
                (error as Error)?.message || 'An unexpected error occurred'
              }
              retryLabel='Retry loading API keys'
              onRetry={() => void refetch()}
            />
          ) : isLoading ? (
            <ListSkeleton rows={2} label='Loading API keys' />
          ) : apiKeys.length === 0 ? (
            <Column spacing='sm' align='center' className='py-12'>
              <MutedText>No API keys yet.</MutedText>
              <MutedText size='sm'>
                {canManage
                  ? 'Create a key to let scripts and integrations call the API as this workspace.'
                  : 'You need Manager or Owner access to create API keys.'}
              </MutedText>
            </Column>
          ) : (
            <Column spacing='sm'>
              {apiKeys.map(apiKey => (
                <ApiKeyRow
                  key={apiKey.id}
                  apiKey={apiKey}
                  canManage={canManage}
                  onToggleActive={k => void handleToggleActive(k)}
                  onRevoke={setRevokeTarget}
                />
              ))}
            </Column>
          )}
        </Column>
      </ContentLayout>
    </>
  );
}
