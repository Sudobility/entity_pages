/**
 * The React Native layout, as Metro resolves it: `UI_PLATFORM` is 'ios'.
 * The components are the web ones (jsdom); what is checked is the page's own
 * wiring of what only React Native's `ContentLayout` uses (the scroll
 * content's style and pull to refresh), which is the same code on every
 * platform. The React Native components themselves are tested in
 * `@sudobility/components-rn`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { client, org, query, mutation, personal } from './fixtures';

const layoutProps = vi.fn();
vi.mock('@sudobility/ui/components', async importOriginal => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    ContentLayout: (props: any) => {
      layoutProps(props);
      return (
        <div>
          {props.header}
          {props.children}
        </div>
      );
    },
  };
});

const refetch = vi.fn();
vi.mock('@sudobility/entity_client', () => ({
  useEntities: () => query([personal, org], { refetch, isRefetching: true }),
  useCreateEntity: () => mutation(),
  useMyInvitations: () => query([], { refetch }),
  useAcceptInvitation: () => mutation(),
  useDeclineInvitation: () => mutation(),
  useEntityMembers: () => query([], { refetch }),
  useUpdateMemberRole: () => mutation(),
  useRemoveMember: () => mutation(),
  useEntityInvitations: () => query([], { refetch }),
  useCreateInvitation: () => mutation(),
  useCancelInvitation: () => mutation(),
  useEntityApiKeys: () => query([], { refetch }),
  useCreateApiKey: () => mutation(),
  useUpdateApiKey: () => mutation(),
  useRevokeApiKey: () => mutation(),
}));

import {
  ApiKeysPage,
  EntityListPage,
  InvitationsPage,
  MembersManagementPage,
} from '../src/pages';

afterEach(() => {
  cleanup();
  layoutProps.mockClear();
  refetch.mockClear();
});

const insets = { paddingBottom: 34, paddingLeft: 0, paddingRight: 0 };

describe('pages on a phone', () => {
  it.each([
    [
      'EntityListPage',
      <EntityListPage client={client} contentContainerStyle={insets} />,
    ],
    [
      'InvitationsPage',
      <InvitationsPage client={client} contentContainerStyle={insets} />,
    ],
    [
      'MembersManagementPage',
      <MembersManagementPage
        client={client}
        entity={org}
        currentUserId='u1'
        contentContainerStyle={insets}
      />,
    ],
    [
      'ApiKeysPage',
      <ApiKeysPage
        client={client}
        entity={org}
        contentContainerStyle={insets}
      />,
    ],
  ])(
    '%s passes the host insets and pull to refresh to the layout',
    (_, page) => {
      render(page);
      const props = layoutProps.mock.lastCall![0];
      expect(props.contentContainerStyle).toBe(insets);
      props.onRefresh();
      expect(refetch).toHaveBeenCalled();
    }
  );

  it('shows the refresh indicator only for a refetch, not the first load', () => {
    render(<EntityListPage client={client} />);
    expect(layoutProps.mock.lastCall![0].refreshing).toBe(true);
  });

  it('passes the insets to a personal workspace notice too', () => {
    render(
      <MembersManagementPage
        client={client}
        entity={personal}
        currentUserId='u1'
        contentContainerStyle={insets}
      />
    );
    expect(layoutProps.mock.lastCall![0].contentContainerStyle).toBe(insets);
  });
});
