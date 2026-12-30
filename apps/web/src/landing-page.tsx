import { useTranslation } from 'react-i18next';
import { ButtonLink } from './components/button-link';
import { Actions, Page } from './components/page';

export const LandingPage = () => {
  const { t } = useTranslation();

  return (
    <Page title="Pfennigfuchser">
      <p>{t('landing.slogan')}</p>
      <Actions>
        <ButtonLink to="sign-up">{t('auth.signUp')}</ButtonLink>
        <ButtonLink variant="outline" to="login">
          {t('auth.login')}
        </ButtonLink>
      </Actions>
      <p>
        <a href="https://github.com/Fadymbt/pfennigfuchser">
          {t('landing.code')}
        </a>
      </p>
    </Page>
  );
};
