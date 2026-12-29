/**
 * Types shared by the pages' layout.
 */
import type { ComponentProps } from 'react';
import type { ContentLayout } from '@sudobility/ui/components';

/**
 * The pages' scroll content style: `ContentLayout`'s `contentContainerStyle`,
 * a plain style object (`{ paddingBottom: 24 }`) both platforms take.
 */
export type ContentContainerStyle = ComponentProps<
  typeof ContentLayout
>['contentContainerStyle'];
