/**
 * @fileoverview Entity List Page
 * @description The user's workspaces: the personal one and the
 * organizations, with a create-organization dialog.
 *
 * Renders full-size; the consuming layout controls width. On React Native
 * the page scrolls itself (pull to refresh); the host passes its safe-area
 * scroll insets as `contentContainerStyle`.
 */

import { useState } from 'react';
import {
  Button,
  Column,
  ContentLayout,
  FormModal,
  Heading,
  Input,
  Text,
  TextArea,
} from '@sudobility/ui/components';
import { EntityList } from '@sudobility/ui/components/entity';
import {
  useEntities,
  useCreateEntity,
  type EntityClient,
} from '@sudobility/entity_client';
import type { EntityWithRole } from '@sudobility/types';
import {
  EmptyPanel,
  ErrorPanel,
  ListSkeleton,
  MutedText,
  PageHeader,
  type ContentContainerStyle,
} from '../components';

export interface EntityListPageProps {
  /** Entity API client */
  client: EntityClient;
  /** Handler for selecting an entity */
  onSelectEntity?: (entity: EntityWithRole) => void;
  /** Handler for navigating to entity settings */
  onNavigateToSettings?: (entitySlug: string) => void;
  /**
   * Style of the scroll content (a plain style object), e.g. the host's
   * safe-area scroll insets on React Native. On web it styles the content
   * region, which scrolls with the page's parent.
   */
  contentContainerStyle?: ContentContainerStyle;
}

const EMPTY_FORM = { displayName: '', description: '' };

/**
 * Page for listing all user's entities with create functionality.
 */
export function EntityListPage({
  client,
  onSelectEntity,
  contentContainerStyle,
}: EntityListPageProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createFormData, setCreateFormData] = useState(EMPTY_FORM);
  const [createError, setCreateError] = useState<string | null>(null);

  const {
    data: entities = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useEntities(client);
  const createEntity = useCreateEntity(client);

  const personalEntities = entities.filter(e => e.entityType === 'personal');
  const organizationEntities = entities.filter(
    e => e.entityType === 'organization'
  );

  const closeCreateForm = () => {
    setShowCreateForm(false);
    setCreateFormData(EMPTY_FORM);
    setCreateError(null);
  };

  const handleCreateSubmit = async () => {
    setCreateError(null);

    if (!createFormData.displayName.trim()) {
      setCreateError('Display name is required');
      return;
    }

    try {
      await createEntity.mutateAsync({
        displayName: createFormData.displayName.trim(),
        description: createFormData.description.trim() || undefined,
      });
      closeCreateForm();
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create organization');
    }
  };

  return (
    <>
      <FormModal
        open={showCreateForm}
        title='Create Organization'
        onClose={closeCreateForm}
        onSave={() => void handleCreateSubmit()}
        saving={createEntity.isPending}
        canSave={!createEntity.isPending}
        saveLabel='Create'
        size='small'
      >
        <Column spacing='md'>
          <Column spacing='xs'>
            <Text size='sm' weight='medium'>
              Display Name
            </Text>
            <Input
              value={createFormData.displayName}
              onChange={e =>
                setCreateFormData(prev => ({
                  ...prev,
                  displayName: e.target.value,
                }))
              }
              onKeyDown={e => {
                if (e.key === 'Enter') void handleCreateSubmit();
              }}
              placeholder='My Organization'
              aria-label='Display Name'
              autoFocus
            />
          </Column>
          <Column spacing='xs'>
            <Text size='sm' weight='medium'>
              Description (optional)
            </Text>
            <TextArea
              value={createFormData.description}
              onChange={description =>
                setCreateFormData(prev => ({ ...prev, description }))
              }
              placeholder='What is this organization for?'
            />
          </Column>
          {createError ? (
            <Text size='sm' className='text-destructive'>
              {createError}
            </Text>
          ) : null}
        </Column>
      </FormModal>

      <ContentLayout
        className='bg-background'
        header={
          <PageHeader
            title='Workspaces'
            subtitle='Manage your personal and organization workspaces'
            action={
              <Button
                variant='primary'
                size='sm'
                aria-label='Create new organization'
                onClick={() => setShowCreateForm(true)}
              >
                New Organization
              </Button>
            }
          />
        }
        contentContainerStyle={contentContainerStyle}
        onRefresh={() => void refetch()}
        refreshing={!!isRefetching && !isLoading}
      >
        <Column spacing='none' className='p-4'>
          {isError && (
            <ErrorPanel
              title='Failed to load workspaces'
              message={
                (error as Error)?.message || 'An unexpected error occurred'
              }
              retryLabel='Retry loading workspaces'
              onRetry={() => void refetch()}
              className='mb-6'
            />
          )}

          {isLoading && <ListSkeleton rows={3} label='Loading workspaces' />}

          {!isLoading && !isError && (
            <>
              {personalEntities.length > 0 && (
                <Column spacing='sm' className='mb-6'>
                  <Heading level={2} size='lg' weight='semibold'>
                    Personal Workspace
                  </Heading>
                  <EntityList
                    entities={personalEntities}
                    onSelect={onSelectEntity}
                  />
                </Column>
              )}

              <Column spacing='sm'>
                <Heading level={2} size='lg' weight='semibold'>
                  Organizations
                </Heading>
                {organizationEntities.length === 0 ? (
                  <EmptyPanel>
                    <MutedText>No organizations yet</MutedText>
                    <Button
                      variant='link'
                      size='sm'
                      onClick={() => setShowCreateForm(true)}
                    >
                      Create your first organization
                    </Button>
                  </EmptyPanel>
                ) : (
                  <EntityList
                    entities={organizationEntities}
                    onSelect={onSelectEntity}
                  />
                )}
              </Column>

              {entities.length === 0 && (
                <EmptyPanel dashed={false}>
                  <MutedText size='lg'>No workspaces found</MutedText>
                  <MutedText size='sm'>
                    Create an organization to get started.
                  </MutedText>
                </EmptyPanel>
              )}
            </>
          )}
        </Column>
      </ContentLayout>
    </>
  );
}
