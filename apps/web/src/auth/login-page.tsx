import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Field, Form } from '@/components/form';
import { Page } from '@/components/page';
import { useLogin } from './user';

export const LoginPage = () => {
  const { t } = useTranslation();
  const login = useLogin();
  const { search } = useLocation(); // keeps the page to open after login

  return (
    <Page card title={t('auth.login')}>
      <Form
        submitLabel={t('auth.login')}
        isPending={login.isPending}
        error={login.error}
        onSubmit={({ email = '', password = '' }) => {
          login.mutate({ email, password });
        }}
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
      </Form>
      <p>
        {t('auth.noAccount')}{' '}
        <Link to={{ pathname: '../sign-up', search }}>{t('auth.signUp')}</Link>
      </p>
    </Page>
  );
};
