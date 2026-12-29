/**
 * Confirmation for a destructive action (remove a member, revoke a key,
 * decline an invitation): the same dialog on every platform.
 */
import { Button, FormModal, Row, Text } from '@sudobility/ui/components';

export interface ConfirmDialogProps {
  /** The pending action; the dialog is closed while it is null. */
  open: boolean;
  title: string;
  message: string;
  /** The destructive button's label. */
  confirmLabel: string;
  /** The keep button's label. */
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <FormModal
      open={open}
      title={title}
      onClose={onCancel}
      size='small'
      closeAriaLabel='Close'
    >
      <Text size='sm' color='muted'>
        {message}
      </Text>
      <Row spacing='sm' justify='end' className='mt-4'>
        <Button variant='outline' onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant='destructive' disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </Row>
    </FormModal>
  );
}
