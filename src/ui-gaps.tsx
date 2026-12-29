/**
 * Props both platforms' components take but `@sudobility/ui`'s generated
 * contract leaves out, widened here in one place so the pages can use them.
 * Nothing else in this package widens a contract type, except the app
 * shell's web-only props (`app/shell.tsx`).
 *
 * Each entry says why it is sound. Remove an entry once the contract carries
 * the prop (CLAUDE.md lists them as gaps for `ui`).
 */
import type { ComponentType } from 'react';
import type { EntityRole, EntityWithRole } from '@sudobility/types';
import { ContentLayout as ContractContentLayout } from '@sudobility/ui/components';
import {
  EntityList as ContractEntityList,
  MemberList as ContractMemberList,
} from '@sudobility/ui/components/entity';

export type PropsOf<C> = C extends ComponentType<infer P> ? P : never;

/**
 * `onSelect(entity)`: the same signature in `@sudobility/components/entity`
 * and `@sudobility/components-rn/entity`. The generator only takes callbacks
 * whose parameters are primitives, so it leaves it out.
 */
export const EntityList = ContractEntityList as ComponentType<
  PropsOf<typeof ContractEntityList> & {
    onSelect?: (entity: EntityWithRole) => void;
  }
>;

/**
 * `onRoleChange(memberId, role)`: the same signature on both platforms
 * (`memberId` is the member's user id on both); left out for the same reason.
 */
export const MemberList = ContractMemberList as ComponentType<
  PropsOf<typeof ContractMemberList> & {
    onRoleChange?: (memberId: string, role: EntityRole) => void;
  }
>;

/**
 * React Native's `ContentLayout` scrolls itself, so it also takes the scroll
 * content's style (the host's safe-area insets) and pull to refresh. The web
 * one relies on a scrolling ancestor, has neither, and ignores them.
 */
export const ContentLayout = ContractContentLayout as ComponentType<
  PropsOf<typeof ContractContentLayout> & {
    /** React Native only: style of the scroll content. Ignored on web. */
    contentContainerStyle?: unknown;
    /** React Native only: pull to refresh. Ignored on web. */
    onRefresh?: () => void;
    refreshing?: boolean;
  }
>;
