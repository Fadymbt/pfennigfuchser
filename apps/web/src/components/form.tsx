import { cn } from 'cn';
import { type ComponentProps, type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { ApiError } from '@/lib/api';

const errorTexts = {
  ALREADY_MEMBER: 'errors.alreadyMember',
  INVOICE_CHANGED: 'errors.invoiceChanged',
  WRONG_STATUS: 'errors.wrongStatus',
  BUSINESS_SUSPENDED: 'errors.businessSuspended',
  TOTAL_TOO_HIGH: 'errors.totalTooHigh',
  WRONG_SERVICE_PERIOD: 'errors.wrongServicePeriod',
  DEPARTMENT_EXISTS: 'errors.departmentExists',
  DEPARTMENT_MISSING: 'errors.departmentMissing',
  EMAIL_TAKEN: 'errors.emailTaken',
  INVALID_CREDENTIALS: 'errors.invalidCredentials',
  INVALID_IBAN: 'errors.invalidIban',
  INVITATION_INVALID: 'errors.invitationInvalid',
  LAST_DEPARTMENT: 'errors.lastDepartment',
  LAST_OWNER: 'errors.lastOwner',
  TAX_ID_MISSING: 'errors.taxIdMissing',
} as const;

const isKnown = (code: string): code is keyof typeof errorTexts =>
  code in errorTexts;

const textFor = (error: Error) => {
  if (!(error instanceof ApiError)) return 'errors.serverDown';
  if (error.status === 429) return 'errors.tooManyTries';
  return isKnown(error.code) ? errorTexts[error.code] : 'errors.unknown';
};

export const ErrorMessage = ({ error }: { error: Error | null }) => {
  const { t } = useTranslation();

  return (
    error && (
      <Alert variant="destructive">
        <AlertDescription>{t(textFor(error))}</AlertDescription>
      </Alert>
    )
  );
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
      <Label htmlFor={id} className="wrap-anywhere">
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

type LongFieldProps = Omit<ComponentProps<'textarea'>, 'className'> & {
  label: string;
  required?: boolean;
};

/** A field for a text of several lines. */
export const LongField = ({
  label,
  required = true,
  ...textarea
}: LongFieldProps) => {
  const { t } = useTranslation();
  const id = useId();

  return (
    <div className="grid content-start gap-2 sm:col-span-full">
      <Label htmlFor={id}>
        {required ? label : `${label} (${t('common.optional')})`}
      </Label>
      <textarea
        id={id}
        required={required}
        rows={2}
        className="field-sizing-content w-full rounded-lg border border-input bg-card px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        {...textarea}
      />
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

type Option<Value extends string> = { value: Value; label: string };

type SelectFieldProps<Value extends string> = {
  label: string;
  name: string;
  value?: Value;
  defaultValue?: Value | undefined;
  required?: boolean;
  options: Option<Value>[];
  onValueChange?: (value: Value) => void;
};

export const SelectField = <Value extends string>({
  label,
  options,
  onValueChange,
  ...select
}: SelectFieldProps<Value>) => {
  const id = useId();

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        onChange={(event) => {
          onValueChange?.(event.target.value as Value);
        }}
        {...select}
      >
        {options.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
};

type CheckGroupProps = {
  title: string;
  name: string;
  options: Option<string>[];
  defaultValues: string[];
};

/** Several checkboxes for one question. */
export const CheckGroup = ({
  title,
  name,
  options,
  defaultValues,
}: CheckGroupProps) => (
  <fieldset className="grid gap-1">
    <legend className="mb-1 text-sm font-medium">{title}</legend>
    {options.map(({ value, label }) => (
      <Label key={value} className="min-h-9 gap-3 leading-snug font-normal">
        <input
          type="checkbox"
          name={name}
          value={value}
          defaultChecked={defaultValues.includes(value)}
          className="size-5 accent-primary"
        />
        {label}
      </Label>
    ))}
  </fieldset>
);

type FieldGroupProps = {
  title: string;
  hint?: string;
  columns?: 2 | 4;
  children: ReactNode;
};

/** A titled part of a long form, with two columns if there is room. */
export const FieldGroup = ({
  title,
  hint,
  columns = 2,
  children,
}: FieldGroupProps) => (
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
    <div
      className={cn(
        'clear-both grid gap-5 sm:grid-cols-2',
        columns === 4 && 'md:grid-cols-4',
      )}
    >
      {children}
    </div>
  </fieldset>
);

type FormProps = {
  submitLabel: string;
  submitVariant?: 'default' | 'outline';
  isPending: boolean;
  error: Error | null;
  success?: string;
  readOnly?: boolean;
  onChange?: () => void;
  // The form itself is only needed for fields with several values.
  onSubmit: (values: Record<string, string>, form: FormData) => void;
  children: ReactNode;
};

export const Form = ({
  submitLabel,
  submitVariant = 'default',
  isPending,
  error,
  success,
  readOnly = false,
  onChange,
  onSubmit,
  children,
}: FormProps) => (
  <form
    className="grid gap-5"
    onChange={onChange}
    onSubmit={(event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      onSubmit(Object.fromEntries(values) as Record<string, string>, values);
    }}
  >
    <fieldset disabled={readOnly} className="contents">
      {children}
    </fieldset>
    <ErrorMessage error={error} />
    {success && (
      <Alert role="status">
        <AlertDescription>{success}</AlertDescription>
      </Alert>
    )}
    {!readOnly && (
      <Button type="submit" variant={submitVariant} disabled={isPending}>
        {submitLabel}
      </Button>
    )}
  </form>
);
