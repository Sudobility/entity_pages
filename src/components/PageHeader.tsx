/**
 * The pages' header: title, optional subtitle and action, and an optional
 * panel under it (the invite / new-key forms extend the header).
 */
import type { ReactNode } from 'react';
import { Column, Heading, Row, Text } from '@sudobility/ui/components';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  action,
  children,
}: PageHeaderProps) {
  return (
    <Column spacing='none' className='border-b border-border bg-background'>
      <Row spacing='md' align='center' justify='between' className='px-4 py-3'>
        <Column spacing='none' className='min-w-0 flex-1'>
          <Heading level={1} size='xl' weight='bold'>
            {title}
          </Heading>
          {subtitle ? (
            <Text size='sm' color='muted' className='truncate'>
              {subtitle}
            </Text>
          ) : null}
        </Column>
        {action}
      </Row>
      {children}
    </Column>
  );
}
