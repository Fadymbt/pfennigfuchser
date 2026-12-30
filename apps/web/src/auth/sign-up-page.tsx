import { Link, useLocation } from 'react-router';
import { AuthForm, Field } from './form';
import { useSignUp } from './user';

export const SignUpPage = () => {
  const signUp = useSignUp();
  const { search } = useLocation(); // keeps the page to open after login

  return (
    <AuthForm
      title="Create your account"
      submitLabel="Sign up"
      isPending={signUp.isPending}
      error={signUp.error}
      onSubmit={({ name = '', email = '', password = '' }) => {
        signUp.mutate({ name, email, password });
      }}
      footer={
        <>
          Already have an account?{' '}
          <Link className="underline" to={{ pathname: '/login', search }}>
            Log in
          </Link>
        </>
      }
    >
      <Field
        label="Your name"
        name="name"
        autoComplete="name"
        maxLength={100}
      />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        hint="At least 12 characters"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        maxLength={128}
      />
    </AuthForm>
  );
};
