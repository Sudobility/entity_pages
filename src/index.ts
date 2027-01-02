/**
 * @fileoverview Entity Pages Library
 * @description Entity/organization management pages and the Firebase-auth
 * app shell with entity wiring, for web and React Native from one source
 * (`@sudobility/ui`).
 *
 * @example
 * ```tsx
 * import { EntityListPage } from '@sudobility/entity_pages';
 *
 * function WorkspacesRoute() {
 *   return (
 *     <EntityListPage
 *       client={entityClient}
 *       onSelectEntity={handleSelectEntity}
 *     />
 *   );
 * }
 * ```
 */

export {
  EntityListPage,
  type EntityListPageProps,
  MembersManagementPage,
  type MembersManagementPageProps,
  InvitationsPage,
  type InvitationsPageProps,
  ApiKeysPage,
  type ApiKeysPageProps,
} from './pages';

// Firebase-auth app shell with entity wiring (subscription-agnostic). An app
// layers its own subscription provider via the wrapper's `AppProviders` slot
// (which renders inside the entity context).
export {
  SudobilityAppWithFirebaseAuthAndEntities,
  type SudobilityAppWithFirebaseAuthAndEntitiesProps,
  useCurrentEntity,
} from './app';

// The workspace a checkout link names (`/<lang>/checkout?…&workspace=<id>`):
// entity id → the entity whose store opens. Pure, no UI.
export { checkoutEntity, type CheckoutEntity } from './checkoutEntity';
