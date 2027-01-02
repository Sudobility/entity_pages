/**
 * @fileoverview The workspace a checkout link is for
 * @description A Windows app sends its buyers to
 * `/<lang>/checkout?…&workspace=<id>` (`@sudobility/payments`,
 * `buildCheckoutUrl`). What is bought belongs to a workspace and the store
 * lives under that workspace's slug, so the web app's checkout route has to
 * name one workspace before it can open the store. No UI: usable on web and
 * React Native alike.
 */

/** What this needs of a workspace (`EntityWithRole` has both). */
export interface CheckoutEntity {
  id: string;
  entitySlug: string;
}

/**
 * The workspace whose store a checkout request opens.
 *
 * - The request names a workspace the user belongs to: that one.
 * - The request names a workspace the user does not belong to: none. The
 *   store of another workspace would sell to the wrong one.
 * - The request names no workspace: the current one.
 *
 * @param workspaceId - The request's `workspaceId` (an entity id, never a slug).
 * @param entities - The workspaces the user belongs to (`useCurrentEntity().entities`).
 * @param currentEntity - The workspace in use.
 */
export function checkoutEntity<T extends CheckoutEntity>(
  workspaceId: string | undefined,
  entities: readonly T[],
  currentEntity: T | null
): T | null {
  if (workspaceId) {
    return entities.find(entity => entity.id === workspaceId) ?? null;
  }
  return currentEntity;
}
