# entity_pages

> **Git policy — never auto-commit or auto-push.** Leave work in the working tree.
> Run `git commit`, `git push`, or `gh pr create` **only when the user explicitly
> asks in that turn**. Approval for an earlier change does not carry forward, and
> finishing a task is not permission to commit it. Stay on the current branch; do
> not create feature branches for code changes.

`@sudobility/entity_pages`: entity/organization management pages
(`EntityListPage`, `MembersManagementPage`, `InvitationsPage`, `ApiKeysPage`)
and `SudobilityAppWithFirebaseAuthAndEntities`, for web and React Native apps
from one source. `README.md` shows how an app wires them. It replaced
`entity_pages_rn` (plan `sudobility/plans/ui.md`, decision 20; done as
`mcp_pages` was in phase 1c).

- **Import UI only from `@sudobility/ui` and its subpaths**
  (`/components`, `/components/entity`, `/building_blocks/firebase`): no
  `react-dom`, `react-native`, `@sudobility/components(-rn)`,
  `@sudobility/building_blocks(_rn)`, `@heroicons/*`, `react-native-svg`, DOM
  element (`<div>`, `<p>`), `window` or `navigator` (eslint enforces it).
  The contract types (`ui/src/**/contract.ts`) are what both platforms
  accept, so a typecheck here is the check for both. Need something the
  contract lacks? Add it to `@sudobility/components` and
  `@sudobility/components-rn` (or the building blocks), regenerate the
  contract in `ui`, never a platform file here.
- **Nothing here widens a contract type** (no casts of `@sudobility/ui`
  components). The contract carries what the pages use (`EntityList.onSelect`,
  `MemberList.onRoleChange`, `ContentLayout`'s `contentContainerStyle` /
  `onRefresh` / `refreshing`, the shell's `baseUrl` / `testMode` /
  `RouterWrapper`). The app shell still passes `baseUrl` / `testMode` /
  `RouterWrapper` only when `UI_PLATFORM === 'web'`: on React Native
  `baseUrl` / `testMode` would mount the shell's built-in `ApiProvider`.
- Behavior that differs by device is a branch on `UI_PLATFORM` or a
  capability (`canCopyText()` / `canShare()` for the new key's Copy or Share button), in the same file.
- Colors are the theme's semantic classes only (`text-destructive`,
  `bg-background`, `border-border`, `bg-primary/5`, `bg-muted`) or the
  components' `color` / `variant` props. Never a palette class (`gray-600`).
- `checkoutEntity(workspaceId, entities, currentEntity)`
  (`src/checkoutEntity.ts`, 0.1.9) is the one home of "which workspace does
  a checkout link name": the web apps' `/<lang>/checkout` routes
  (`shaperouter_app`, `shapeshyft_app`, `whisperly_app`) use it; it was a
  copy in each. Pure, no UI import; an id the user does not belong to is
  null, never the current entity.
- Each page is a `ContentLayout`: header pinned; on web the content scrolls
  with the page's parent, on React Native the layout's `ScrollView` scrolls it
  (pull to refresh) with the host's insets as `contentContainerStyle`.
  Destructive actions are confirmed in `ConfirmDialog` (a `FormModal`) on both
  platforms; failed actions show as `ActionError` above the list.
- Member mutations take the member's **user id** (`MemberList` passes
  `member.userId`), as the API keys members by user.
- Permission gating mirrors the server: `getPermissionsForRole(entity.userRole)`
  (`ApiKeysPage` hides write controls without `canManageApiKeys`); members and
  invitations are managed by an `owner`.
- The app shell reads the user with `useAuthUser` from
  `@sudobility/auth_lib/auth-native` (plain React, no Firebase SDK import, the
  same shared context as `auth-js`), falling back to the API context's
  `userId`. Never `auth-js`: it imports `firebase/auth`, which would land in
  React Native bundles. There is no `VITE_API_URL` fallback (`import.meta`
  does not exist under Metro): pass `apiUrl`.
- Before `@sudobility/ui` is published, test against the sibling working
  trees: build them, then from `~/projects`
  `ui/scripts/dev-sync.sh mail_box_components,mail_box_components_rn,ui,building_blocks,building_blocks_rn entity_pages`.
  A `bun install` here undoes it.
- Build is plain `tsc` + `scripts/fix-esm-imports.mjs`; styling is Tailwind
  class names the host app compiles (NativeWind on React Native, which reads
  `src` through the `react-native` condition).
- Tests (`tests/`) render the web components in jsdom with
  `@sudobility/entity_client` mocked; `tests/phone.test.tsx` checks what only
  React Native's layout uses; `tests/app.test.tsx` mocks the platform shell.

    bun run test:unit   # vitest (never `bun test`)
    bun run verify      # typecheck + lint + test:unit + build

Published to GitHub Packages by CI (`.github/workflows/ci-cd.yml`) on push to
`main`; do not publish by hand unless asked.
