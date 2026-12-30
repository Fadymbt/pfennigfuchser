import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { AuthForm, Field } from './form';
import { useSignUp } from './user';

export const SignUpPage = () => {
  const { t, i18n } = useTranslation();
  const signUp = useSignUp();
  const { search } = useLocation(); // keeps the page to open after login

  return (
    <AuthForm
      title={t('auth.createAccount')}
      submitLabel={t('auth.signUp')}
      isPending={signUp.isPending}
      error={signUp.error}
      onSubmit={({ name = '', email = '', password = '' }) => {
        const locale = i18n.language === 'de' ? 'de' : 'en';
        signUp.mutate({ name, email, password, locale });
      }}
      footer={
        <>
          {t('auth.hasAccount')}{' '}
          <Link className="underline" to={{ pathname: '../login', search }}>
            {t('auth.login')}
          </Link>
        </>
      }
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
    </AuthForm>
  );
};
