/**
 * The app shell, with the platform shell mocked: what is checked is the
 * entity wiring this package adds (provider order, the entity client's URL,
 * the signed-in user) and that only web gets the web-only shell props.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

const shellProps = vi.fn();
const api = { networkClient: { request: vi.fn() }, userId: 'api-user' };
let apiValue: typeof api | null = api;
vi.mock('@sudobility/ui/building_blocks/firebase', () => ({
  useApiSafe: () => apiValue,
  SudobilityAppWithFirebaseAuth: (props: any) => {
    shellProps(props);
    const { AppProviders, children } = props;
    return <AppProviders>{children}</AppProviders>;
  },
}));

let platform = 'web';
vi.mock('@sudobility/ui', () => ({
  get UI_PLATFORM() {
    return platform;
  },
}));

let authUser: { uid: string; email: string | null } | null = null;
vi.mock('@sudobility/auth_lib/auth-context', () => ({
  useAuthUser: () => authUser,
}));

const providerProps = vi.fn();
const clients: unknown[] = [];
vi.mock('@sudobility/entity_client', () => ({
  EntityClient: class {
    constructor(public config: unknown) {
      clients.push(config);
    }
  },
  CurrentEntityProvider: ({ children, ...p }: any) => {
    providerProps(p);
    return <div data-testid='entity-provider'>{children}</div>;
  },
  useCurrentEntity: () => null,
}));

import * as lib from '../src';
import { SudobilityAppWithFirebaseAuthAndEntities } from '../src';

const AuthProviderWrapper = ({ children }: { children: ReactNode }) => (
  <>{children}</>
);
const base = { i18n: {} as any, AuthProviderWrapper };

afterEach(cleanup);
beforeEach(() => {
  shellProps.mockClear();
  providerProps.mockClear();
  clients.length = 0;
  platform = 'web';
  apiValue = api;
  authUser = null;
});

describe('exports', () => {
  it('exports the pages, the shell and useCurrentEntity', () => {
    for (const name of [
      'EntityListPage',
      'MembersManagementPage',
      'InvitationsPage',
      'ApiKeysPage',
      'SudobilityAppWithFirebaseAuthAndEntities',
      'useCurrentEntity',
    ]) {
      expect(typeof (lib as any)[name]).toBe('function');
    }
  });
});

describe('SudobilityAppWithFirebaseAuthAndEntities', () => {
  it('builds the entity client at <apiUrl>/api/v1 from the API network client', () => {
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(screen.getByTestId('entity-provider').textContent).toBe('app');
    expect(clients).toEqual([
      { baseUrl: 'https://api.x/api/v1', networkClient: api.networkClient },
    ]);
  });

  it('honours the deprecated entityApiUrl', () => {
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
        entityApiUrl='https://entities.x'
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(clients[0]).toMatchObject({ baseUrl: 'https://entities.x' });
  });

  it('scopes entities to the auth user, else to the API user id', () => {
    authUser = { uid: 'auth-user', email: 'a@x' };
    const { unmount } = render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(providerProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ user: { uid: 'auth-user', email: 'a@x' } })
    );
    unmount();
    authUser = null;
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(providerProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ user: { uid: 'api-user', email: null } })
    );
  });

  it('renders AppProviders inside the entity context', () => {
    const AppProviders = ({ children }: { children: ReactNode }) => (
      <section data-testid='app-providers'>{children}</section>
    );
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
        AppProviders={AppProviders}
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(
      screen
        .getByTestId('entity-provider')
        .contains(screen.getByTestId('app-providers'))
    ).toBe(true);
  });

  it('uses a custom AuthAwareEntityProvider instead of the default', () => {
    const Custom = ({ children }: { children: ReactNode }) => (
      <section data-testid='custom'>{children}</section>
    );
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
        AuthAwareEntityProvider={Custom}
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(screen.getByTestId('custom').textContent).toBe('app');
    expect(screen.queryByTestId('entity-provider')).toBeNull();
  });

  it('renders without entities when there is no API URL or network client', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    apiValue = null;
    render(
      <SudobilityAppWithFirebaseAuthAndEntities {...base}>
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(screen.getByText('app')).toBeTruthy();
    expect(screen.queryByTestId('entity-provider')).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('passes the web-only shell props on web', () => {
    const RouterWrapper = ({ children }: { children: ReactNode }) => (
      <>{children}</>
    );
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
        testMode
        RouterWrapper={RouterWrapper}
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    expect(shellProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        baseUrl: 'https://api.x',
        testMode: true,
        RouterWrapper,
        AuthProviderWrapper,
      })
    );
  });

  it('drops them on React Native', () => {
    platform = 'ios';
    render(
      <SudobilityAppWithFirebaseAuthAndEntities
        {...base}
        apiUrl='https://api.x'
        testMode
      >
        <span>app</span>
      </SudobilityAppWithFirebaseAuthAndEntities>
    );
    const props = shellProps.mock.lastCall![0];
    expect(props).not.toHaveProperty('baseUrl');
    expect(props).not.toHaveProperty('testMode');
    expect(props).not.toHaveProperty('RouterWrapper');
    expect(props.AuthProviderWrapper).toBe(AuthProviderWrapper);
    expect(clients[0]).toMatchObject({ baseUrl: 'https://api.x/api/v1' });
  });
});
