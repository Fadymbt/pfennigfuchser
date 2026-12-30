import { Link, useLocation } from 'react-router';
import { AuthForm, Field } from './form';
import { useLogin } from './user';

export const LoginPage = () => {
  const login = useLogin();
  const { search } = useLocation(); // keeps the page to open after login

  return (
    <AuthForm
      title="Log in"
      submitLabel="Log in"
      isPending={login.isPending}
      error={login.error}
      onSubmit={({ email = '', password = '' }) => {
        login.mutate({ email, password });
      }}
      footer={
        <>
          No account yet?{' '}
          <Link className="underline" to={{ pathname: '/sign-up', search }}>
            Sign up
          </Link>
        </>
      }
    >
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
      />
    </AuthForm>
  );
};
