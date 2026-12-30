import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Field, Form } from '@/components/form';
import { Page } from '@/components/page';
import { useSignUp } from './user';

export const SignUpPage = () => {
  const { t, i18n } = useTranslation();
  const signUp = useSignUp();
  const { search } = useLocation(); // keeps the page to open after login

  return (
    <Page card title={t('auth.createAccount')}>
      <Form
        submitLabel={t('auth.signUp')}
        isPending={signUp.isPending}
        error={signUp.error}
        onSubmit={({ name = '', email = '', password = '' }) => {
          const locale = i18n.language === 'de' ? 'de' : 'en';
          signUp.mutate({ name, email, password, locale });
        }}
      >
        <Field
          label={t('auth.name')}
          name="name"
          autoComplete="name"
          maxLength={100}
        />
        <Field
          label={t('auth.email')}
          name="email"
          type="email"
          autoComplete="email"
        />
        <Field
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
        />
      </Form>
      <p>
        {t('auth.hasAccount')}{' '}
        <Link to={{ pathname: '../login', search }}>{t('auth.login')}</Link>
      </p>
    </Page>
  );
};
