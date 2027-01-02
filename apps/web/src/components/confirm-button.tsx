import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Actions } from './page';
import { Button } from './ui/button';

type ConfirmButtonProps = {
  label: string;
  description?: string; // names the entry of a list for screen readers
  question: string;
  variant?: 'default' | 'outline' | 'destructive';
  disabled?: boolean;
  isPending: boolean;
  onConfirm: () => void;
};

/** Asks once more before it does something that is hard to undo. */
export const ConfirmButton = ({
  label,
  description,
  question,
  variant = 'destructive',
  disabled = false,
  isPending,
  onConfirm,
}: ConfirmButtonProps) => {
  const { t } = useTranslation();
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <Actions>
        <Button
          variant={variant}
          disabled={disabled}
          aria-label={description}
          onClick={() => {
            setIsAsking(true);
          }}
        >
          {label}
        </Button>
      </Actions>
    );
  }

  return (
    <div role="group" aria-label={question} className="grid gap-3">
      <p>{question}</p>
      <Actions>
        <Button
          variant={variant}
          disabled={disabled || isPending}
          onClick={onConfirm}
        >
          {label}
        </Button>
        {/* The safe answer gets the focus. */}
        <Button
          autoFocus
          variant="outline"
          onClick={() => {
            setIsAsking(false);
          }}
        >
          {t('common.goBack')}
        </Button>
      </Actions>
    </div>
  );
};
