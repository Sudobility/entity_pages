/**
 * Loading, error and empty states shared by the pages.
 */
import type { ReactNode } from 'react';
import {
  Alert,
  Button,
  Column,
  Skeleton,
  Text,
  VisuallyHidden,
  cn,
} from '@sudobility/ui/components';

/** Rows of pulsing placeholders while a list loads. */
export function ListSkeleton({ rows, label }: { rows: number; label: string }) {
  return (
    <Column spacing='sm'>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} variant='rectangle' className='h-16 w-full' />
      ))}
      <VisuallyHidden>{`${label}...`}</VisuallyHidden>
    </Column>
  );
}

/** A failed load, with a retry button. */
export function ErrorPanel({
  title,
  message,
  retryLabel,
  onRetry,
  className,
}: {
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <Column spacing='sm' align='center' className={className}>
      <Alert variant='error' title={title} description={message} />
      <Button
        variant='primary'
        size='sm'
        aria-label={retryLabel}
        onClick={onRetry}
      >
        Retry
      </Button>
    </Column>
  );
}

/** A failed action (role change, revoke, …), dismissible. */
export function ActionError({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  if (!message) return null;
  return (
    <Column spacing='xs' align='start' className='mb-4'>
      <Alert variant='error' description={message} />
      <Button variant='ghost' size='sm' onClick={onDismiss}>
        Dismiss
      </Button>
    </Column>
  );
}

/** A centred empty state, dashed by default. */
export function EmptyPanel({
  dashed = true,
  children,
}: {
  dashed?: boolean;
  children: ReactNode;
}) {
  return (
    <Column
      spacing='xs'
      align='center'
      className={cn(
        'px-4 py-8',
        dashed && 'rounded-lg border border-dashed border-border'
      )}
    >
      <>{children}</>
    </Column>
  );
}

/** Centred muted text. */
export function MutedText({
  children,
  size = 'base',
}: {
  children: string;
  size?: 'sm' | 'base' | 'lg';
}) {
  return (
    <Text size={size} color='muted' align='center'>
      {children}
    </Text>
  );
}
