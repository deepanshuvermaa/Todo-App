import React from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';

/**
 * ConfirmDialog — Astryx Dialog replacement for destructive & confirmation prompts
 */
const ConfirmDialog = ({ state, onClose }) => {
  if (!state) return null;

  const {
    message,
    detail,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    onConfirm
  } = state;

  const handleConfirm = () => {
    onClose();
    onConfirm?.();
  };

  return (
    <Dialog
      isOpen={Boolean(state)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width={400}
      purpose="required"
    >
      <DialogHeader
        title={message}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      <div className="space-y-5 pt-2">
        {detail && (
          <Text type="body" color="secondary">
            {detail}
          </Text>
        )}
        <div className="flex justify-end gap-2">
          <Button label={cancelLabel} variant="secondary" size="sm" onClick={onClose} />
          <Button
            label={confirmLabel}
            variant={danger ? 'destructive' : 'primary'}
            size="sm"
            onClick={handleConfirm}
          />
        </div>
      </div>
    </Dialog>
  );
};

export default ConfirmDialog;
