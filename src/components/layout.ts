/**
 * Types shared by the pages' layout.
 */
import type { ComponentProps } from 'react';
import type { ContentLayout } from '@sudobility/ui/components';

/**
 * The pages' scroll content style: `ContentLayout`'s `contentContainerStyle`,
 * the style object of the platform the page runs on. A React Native host
 * passes its `ViewStyle` (`useScrollContentStyle()`) as is, a web host a
 * `CSSProperties` or a plain `{ paddingBottom: 24 }`.
 */
export type ContentContainerStyle = ComponentProps<
  typeof ContentLayout
>['contentContainerStyle'];
