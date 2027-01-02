# @sudobility/entity_pages

Entity/organization management pages (workspaces, members, invitations,
entity API keys) and a Firebase-auth app shell with entity wiring, for **web
and React Native apps alike**: one source, built only from `@sudobility/ui`
and its subpaths, which resolve to `@sudobility/components(-rn)` and
`@sudobility/building_blocks(_rn)` per platform. Every color is one of the
theme's semantic classes, so the pages follow the app's theme and dark mode.
It replaces `@sudobility/entity_pages_rn`.

## Installation

`@sudobility/*` packages are published to GitHub Packages
(`@sudobility:registry=https://npm.pkg.github.com`, as this repo's `.npmrc`).

```bash
bun add @sudobility/entity_pages
```

Peers: `react`, `@tanstack/react-query`, `@sudobility/ui`,
`@sudobility/entity_client`, `@sudobility/types`, `@sudobility/auth_lib`,
plus what `@sudobility/ui` needs on the platform:

- **web**: `@sudobility/components`, `@sudobility/building_blocks` (the app
  shell) and `@sudobility/design`;
- **React Native**: `@sudobility/components-rn`,
  `@sudobility/building_blocks_rn` (the app shell), `react-native` and
  `nativewind`.

Web consumers get compiled ESM (`dist`); Metro reads `src` through the
`react-native` export condition, so NativeWind styles the `className`s.

## Setup

Add the package to Tailwind's `content` so its classes are generated:

```js
// web
'./node_modules/@sudobility/entity_pages/dist/**/*.js',
// React Native (NativeWind)
'./node_modules/@sudobility/entity_pages/{src,dist}/**/*.{js,ts,tsx}',
```

## Pages

```tsx
import {
  EntityListPage,
  MembersManagementPage,
  InvitationsPage,
  ApiKeysPage,
} from '@sudobility/entity_pages';
import { EntityClient } from '@sudobility/entity_client';

const client = new EntityClient({ baseUrl: `${API_URL}/api/v1`, networkClient });

<EntityListPage client={client} onSelectEntity={handleSelect} />
<MembersManagementPage client={client} entity={entity} currentUserId={userId} />
<InvitationsPage client={client} onInvitationAccepted={refresh} />
<ApiKeysPage client={client} entity={entity} />
```

| Component | What it does |
| --- | --- |
| `EntityListPage` | The personal workspace and the organizations; select one; create an organization (dialog). |
| `MembersManagementPage` | Members with role changes and removal (owner), an invite panel under the header, and the entity's pending invitations with cancel (owner). Personal workspaces get a notice. |
| `InvitationsPage` | The user's pending invitations, accept or decline (confirmed). |
| `ApiKeysPage` | Entity API keys: create (the secret is shown once, with Copy where there is a clipboard), activate/deactivate, revoke (confirmed). Write controls need `canManageApiKeys`. |

Each page takes an `EntityClient` and fetches through `@sudobility/entity_client`
hooks, handles loading, error (with retry) and empty states, confirms
destructive actions in a dialog, and shows a failed action as an error above
its list. `MembersManagementPage`'s `entity` may be a subset
(`id`, `entitySlug`, `displayName`, `userRole`, optional `entityType`).

On **web** a page renders its header pinned over content that scrolls with
the page's parent (`ContentLayout`). On **React Native** the page fills its
screen and scrolls itself, with pull to refresh; pass the screen's safe-area
scroll insets as `contentContainerStyle`:

```tsx
<InvitationsPage client={client} contentContainerStyle={useScrollContentStyle()} />
```

## App shell

```tsx
import {
  SudobilityAppWithFirebaseAuthAndEntities,
  useCurrentEntity,
} from '@sudobility/entity_pages';

<SudobilityAppWithFirebaseAuthAndEntities
  i18n={i18n}
  AuthProviderWrapper={AuthProvider}
  ApiProvider={ApiProvider}           // required on React Native; web has a default
  apiUrl="https://api.myapp.com"
  AppProviders={EntityAwareSubscriptionProvider} // optional, app-owned
>
  <App />
</SudobilityAppWithFirebaseAuthAndEntities>
```

It wraps `@sudobility/ui/building_blocks/firebase`' `SudobilityAppWithFirebaseAuth`
with a `CurrentEntityProvider` whose `EntityClient` calls `<apiUrl>/api/v1`
through the API provider's network client, scoped to the signed-in user (auth_lib's
shared auth context, else the API context's `userId`). It is
subscription-agnostic: `AppProviders` renders inside the entity context and can
read `useCurrentEntity()`. `AuthAwareEntityProvider` replaces the default entity
provider. Web only: `testMode` and `RouterWrapper` go to the web shell (they
are dropped on React Native), and `apiUrl` is also the web `ApiProvider`'s base URL.

## The workspace a checkout link names

A Windows app sends its buyers to the web app's
`/<lang>/checkout?…&workspace=<id>` (`@sudobility/payments`). Where the
store lives under a workspace's slug, the route finds the workspace first:

```ts
import { checkoutEntity } from '@sudobility/entity_pages';

const { entities, currentEntity } = useCurrentEntity();
const entity = checkoutEntity(request?.workspaceId, entities, currentEntity);
// the entity the link names when the user belongs to it; null when they do
// not (never the current one: that would sell to the wrong workspace); the
// current one when the link names none
```

Pure, no UI; the id is an entity id, never a slug.

## Migrating from `@sudobility/entity_pages_rn`

- Import from `@sudobility/entity_pages`; change the Tailwind `content` path
  and the dependency (peers: `@sudobility/ui`, `@sudobility/auth_lib`; no
  `react-native-svg`).
- The pages' props are the same, `contentContainerStyle` included.
- Confirmations are dialogs on both platforms, not `Alert.alert`; failed
  actions show inline instead of an alert.
- The app shell takes the web names: `AuthProviderWrapper` (not
  `AuthProvider`), `ApiProvider` (not `ApiProviderComponent`).

## Commands

    bun run test:unit   # vitest: the pages (web components), the app shell, the phone layout
    bun run verify      # typecheck + lint + test:unit + build

## License

BUSL-1.1
