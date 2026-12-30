import { type ComponentProps, type ReactNode, useId } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api';

const messages: Record<string, string> = {
  EMAIL_TAKEN: 'An account with this email already exists.',
  INVALID_CREDENTIALS: 'The email or the password is wrong.',
};

const messageFor = (error: Error): string => {
  if (!(error instanceof ApiError)) return 'The server cannot be reached.';
  if (error.status === 429) return 'Too many tries. Please wait a minute.';
  return messages[error.code] ?? 'Something went wrong. Please try again.';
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

type AuthFormProps = {
  title: string;
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: (values: Record<string, string>) => void;
  children: ReactNode;
  footer: ReactNode;
};

export const AuthForm = ({
  title,
  submitLabel,
  isPending,
  error,
  onSubmit,
  children,
  footer,
}: AuthFormProps) => (
  <main className="mx-auto max-w-sm px-4 py-16">
    <title>{`${title} · Pfennigfuchser`}</title>
    <Card>
      <CardContent>
        <h1 className="text-2xl font-bold">{title}</h1>
        <form
          className="mt-6 grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            onSubmit(Object.fromEntries(values) as Record<string, string>);
          }}
        >
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{messageFor(error)}</AlertDescription>
            </Alert>
          )}
          {children}
          <Button type="submit" size="lg" disabled={isPending}>
            {submitLabel}
          </Button>
        </form>
        <p className="mt-6">{footer}</p>
      </CardContent>
    </Card>
  </main>
);
