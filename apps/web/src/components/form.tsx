import { type ComponentProps, type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { ApiError } from '@/lib/api';

const errorTexts = {
  EMAIL_TAKEN: 'errors.emailTaken',
  INVALID_CREDENTIALS: 'errors.invalidCredentials',
} as const;

const isKnown = (code: string): code is keyof typeof errorTexts =>
  code in errorTexts;

const textFor = (error: Error) => {
  if (!(error instanceof ApiError)) return 'errors.serverDown';
  if (error.status === 429) return 'errors.tooManyTries';
  return isKnown(error.code) ? errorTexts[error.code] : 'errors.unknown';
};

type FieldProps = ComponentProps<typeof Input> & {
  label: string;
  hint?: string;
};

export const Field = ({ label, hint, ...input }: FieldProps) => {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        required
        aria-describedby={hint ? hintId : undefined}
        {...input}
      />
      {hint && (
        <p id={hintId} className="text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
};

type FormProps = {
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: (values: Record<string, string>) => void;
  children: ReactNode;
};

export const Form = ({
  submitLabel,
  isPending,
  error,
  onSubmit,
  children,
}: FormProps) => {
  const { t } = useTranslation();

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        onSubmit(Object.fromEntries(values) as Record<string, string>);
      }}
    >
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{t(textFor(error))}</AlertDescription>
        </Alert>
      )}
      {children}
      <Button type="submit" disabled={isPending}>
        {submitLabel}
      </Button>
    </form>
  );
};
