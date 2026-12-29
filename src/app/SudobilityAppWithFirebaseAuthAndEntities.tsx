/**
 * SudobilityAppWithFirebaseAuthAndEntities - App wrapper with Firebase auth
 * and entity support, for web and React Native.
 *
 * Extends `@sudobility/ui/building_blocks/firebase`' SudobilityAppWithFirebaseAuth
 * (building_blocks on web, building_blocks_rn on React Native) with a
 * CurrentEntityProvider (entity_client) wired to the signed-in user, so the
 * app knows the current organization/workspace.
 *
 * This wrapper is intentionally subscription-agnostic: entities and
 * subscriptions are independent concerns, so entity_pages has NO dependency on
 * @sudobility/subscription_pages. An app that wants entity-aware subscriptions
 * layers its own provider via `AppProviders` — that slot renders INSIDE the
 * entity context, so it can read `useCurrentEntity()` and drive RevenueCat.
 */
import {
  useMemo,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  SudobilityAppWithFirebaseAuth,
  useApiSafe,
} from '@sudobility/ui/building_blocks/firebase';
// The auth-context barrel is plain React on every platform (no Firebase SDK);
// `useAuthUser` reads the shared context auth_lib's `createFirebaseAuthContext`
// feeds on web and React Native alike. Not `auth-native`: its RN hook
// `require`s @react-native-firebase/auth, which web bundlers then try to parse.
import { useAuthUser } from '@sudobility/auth_lib/auth-context';
import {
  CurrentEntityProvider,
  EntityClient,
  useCurrentEntity,
} from '@sudobility/entity_client';

// Re-exported for apps that compose their own entity-aware subscription
// provider in `AppProviders`.
export { useCurrentEntity };

declare const process: { env: { NODE_ENV?: string } };

/** The platform shell's props (the contract's: what both platforms take). */
type ShellProps = Omit<
  ComponentProps<typeof SudobilityAppWithFirebaseAuth>,
  'AppProviders'
>;

export interface SudobilityAppWithFirebaseAuthAndEntitiesProps extends ShellProps {
  /**
   * Base URL for the API. The EntityClient calls `${apiUrl}/api/v1`; on web
   * it is also the built-in ApiProvider's base URL.
   *
   * @example "https://api.myapp.com"
   */
  apiUrl?: string;

  /**
   * @deprecated Use apiUrl instead. Will be removed in future version.
   */
  entityApiUrl?: string;

  /**
   * Custom AuthAwareEntityProvider component (optional).
   * Defaults to a built-in provider that builds an EntityClient from the
   * ApiProvider's network client when `apiUrl`/`entityApiUrl` is provided.
   */
  AuthAwareEntityProvider?: ComponentType<{ children: ReactNode }>;

  /**
   * Additional providers rendered INSIDE the entity context (and, on web,
   * outside the router). Use this to layer app-specific providers such as an
   * entity-aware subscription provider (reading `useCurrentEntity()`).
   */
  AppProviders?: ComponentType<{ children: ReactNode }>;
}

/**
 * Default entity provider: builds an EntityClient from the ApiProvider's
 * network client and scopes it to the signed-in user.
 */
function DefaultAuthAwareEntityProvider({
  children,
  entityUrl,
}: {
  children: ReactNode;
  entityUrl: string;
}) {
  const api = useApiSafe();
  const networkClient = api?.networkClient;
  const authUser = useAuthUser();
  // The auth context's user where the app's auth provider feeds it, else the
  // API context's user id (an app with its own auth provider).
  const uid = authUser?.uid ?? api?.userId ?? null;
  const email = authUser?.email ?? null;

  const entityClient = useMemo(
    () =>
      entityUrl && networkClient
        ? new EntityClient({ baseUrl: entityUrl, networkClient })
        : null,
    [entityUrl, networkClient]
  );
  const user = useMemo(() => (uid ? { uid, email } : null), [uid, email]);

  if (!entityClient) {
    if (!entityUrl && process.env.NODE_ENV !== 'production') {
      console.warn(
        '[SudobilityAppWithFirebaseAuthAndEntities] No apiUrl or AuthAwareEntityProvider provided. ' +
          'Entity features are disabled. Provide apiUrl or AuthAwareEntityProvider to enable them.'
      );
    }
    return <>{children}</>;
  }

  return (
    <CurrentEntityProvider client={entityClient} user={user}>
      {children}
    </CurrentEntityProvider>
  );
}

/**
 * SudobilityAppWithFirebaseAuthAndEntities - entity-aware app wrapper
 *
 * @example
 * ```tsx
 * import { SudobilityAppWithFirebaseAuthAndEntities } from '@sudobility/entity_pages';
 *
 * function App() {
 *   return (
 *     <SudobilityAppWithFirebaseAuthAndEntities
 *       i18n={i18n}
 *       AuthProviderWrapper={AuthProvider}
 *       apiUrl="https://api.myapp.com"
 *       AppProviders={EntityAwareSubscriptionProvider} // app-owned, optional
 *     >
 *       <Routes />
 *     </SudobilityAppWithFirebaseAuthAndEntities>
 *   );
 * }
 * ```
 */
export function SudobilityAppWithFirebaseAuthAndEntities({
  apiUrl,
  entityApiUrl, // deprecated, use apiUrl
  AuthAwareEntityProvider: AuthAwareEntityProviderProp,
  AppProviders,
  testMode = false,
  baseUrl,
  RouterWrapper,
  children,
  ...shellProps
}: SudobilityAppWithFirebaseAuthAndEntitiesProps) {
  const baseApiUrl = apiUrl ?? baseUrl ?? '';
  const entityUrl = entityApiUrl || (baseApiUrl ? `${baseApiUrl}/api/v1` : '');

  // Rendered inside the shell's auth and API providers, so useApiSafe() and
  // the auth user are available.
  const EntityProviders = useMemo(() => {
    function Providers({ children: inner }: { children: ReactNode }) {
      let content: ReactNode = inner;
      if (AppProviders) {
        content = <AppProviders>{content}</AppProviders>;
      }
      if (AuthAwareEntityProviderProp) {
        return (
          <AuthAwareEntityProviderProp>{content}</AuthAwareEntityProviderProp>
        );
      }
      return (
        <DefaultAuthAwareEntityProvider entityUrl={entityUrl}>
          {content}
        </DefaultAuthAwareEntityProvider>
      );
    }
    return Providers;
  }, [AppProviders, AuthAwareEntityProviderProp, entityUrl]);

  // Web only: the web shell's built-in ApiProvider and router. On React
  // Native, `baseUrl` / `testMode` would mount the shell's own ApiProvider
  // (apps pass `ApiProvider` there) and there is no default router.
  const webOnly =
    UI_PLATFORM === 'web'
      ? { baseUrl: baseApiUrl, testMode, RouterWrapper }
      : {};

  return (
    <SudobilityAppWithFirebaseAuth
      {...shellProps}
      {...webOnly}
      AppProviders={EntityProviders}
    >
      {children}
    </SudobilityAppWithFirebaseAuth>
  );
}

export default SudobilityAppWithFirebaseAuthAndEntities;
