import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { AuthForm, Field } from './form';
import { useLogin } from './user';

export const LoginPage = () => {
  const { t } = useTranslation();
  const login = useLogin();
  const { search } = useLocation(); // keeps the page to open after login

  return (
    <AuthForm
      title={t('auth.login')}
      submitLabel={t('auth.login')}
      isPending={login.isPending}
      error={login.error}
      onSubmit={({ email = '', password = '' }) => {
        login.mutate({ email, password });
      }}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <Link className="underline" to={{ pathname: '../sign-up', search }}>
            {t('auth.signUp')}
          </Link>
        </>
      }
    >
      <Field
        label={t('auth.email')}
        name="email"
        type="email"
        autoComplete="email"
      />
      <Field
        label={t('auth.password')}
        name="password"
        type="password"
        autoComplete="current-password"
      />
    </AuthForm>
  );
};
