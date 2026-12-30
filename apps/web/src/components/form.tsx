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
  INVALID_IBAN: 'errors.invalidIban',
  TAX_ID_MISSING: 'errors.taxIdMissing',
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

export const Field = ({
  label,
  hint,
  required = true,
  ...input
}: FieldProps) => {
  const { t } = useTranslation();
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>
        {required ? label : `${label} (${t('common.optional')})`}
      </Label>
      <Input
        id={id}
        required={required}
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

type CheckFieldProps = Omit<ComponentProps<'input'>, 'type' | 'className'> & {
  label: string;
  hint: string;
};

export const CheckField = ({ label, hint, ...input }: CheckFieldProps) => {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 sm:col-span-2">
      <input
        id={id}
        type="checkbox"
        aria-describedby={hintId}
        className="size-5 accent-primary"
        {...input}
      />
      <Label htmlFor={id} className="leading-snug">
        {label}
      </Label>
      <p id={hintId} className="col-start-2 text-muted-foreground">
        {hint}
      </p>
    </div>
  );
};

type FieldGroupProps = { title: string; hint?: string; children: ReactNode };

/** A titled part of a long form, with two columns if there is room. */
export const FieldGroup = ({ title, hint, children }: FieldGroupProps) => (
  <fieldset className="min-w-0 rounded-xl bg-card p-6 text-sm ring-1 ring-foreground/10">
    {/* Floating keeps the legend inside the box. */}
    <legend className="float-left mb-4 w-full text-base font-semibold">
      {title}
      {hint && (
        <span className="mt-1 block text-sm font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </legend>
    <div className="clear-both grid gap-5 sm:grid-cols-2">{children}</div>
  </fieldset>
);

type FormProps = {
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  success?: string;
  readOnly?: boolean;
  onChange?: () => void;
  onSubmit: (values: Record<string, string>) => void;
  children: ReactNode;
};

export const Form = ({
  submitLabel,
  isPending,
  error,
  success,
  readOnly = false,
  onChange,
  onSubmit,
  children,
}: FormProps) => {
  const { t } = useTranslation();

  return (
    <form
      className="grid gap-5"
      onChange={onChange}
      onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        onSubmit(Object.fromEntries(values) as Record<string, string>);
      }}
    >
      <fieldset disabled={readOnly} className="contents">
        {children}
      </fieldset>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{t(textFor(error))}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert role="status">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}
      {!readOnly && (
        <Button type="submit" disabled={isPending}>
          {submitLabel}
        </Button>
      )}
    </form>
  );
};
