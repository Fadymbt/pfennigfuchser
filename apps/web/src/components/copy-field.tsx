import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from './form';
import { Button } from './ui/button';

type CopyFieldProps = { label: string; hint: string; value: string };

/** A text to copy, such as a link. */
export const CopyField = ({ label, hint, value }: CopyFieldProps) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState('');

  return (
    <div className="grid gap-3">
      <Field
        label={label}
        hint={hint}
        value={value}
        readOnly
        onFocus={(event) => {
          event.target.select();
        }}
      />
      <Button
        variant="outline"
        onClick={() => {
          // Without permission to copy, the text can still be selected.
          navigator.clipboard.writeText(value).then(
            () => {
              setCopied(value);
            },
            () => undefined,
          );
        }}
      >
        <span aria-live="polite">
          {t(copied === value ? 'common.copied' : 'common.copy')}
        </span>
      </Button>
    </div>
  );
};
