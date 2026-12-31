import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router';
import { useLogout, useUser } from '@/auth/user';
import { ButtonLink } from '@/components/button-link';
import { ErrorMessage } from '@/components/form';
import { Actions, Page, PageMessage } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useAcceptInvitation, useInvitation } from './team';

export const InvitationPage = () => {
  const { t } = useTranslation();
  const { token = '' } = useParams();
  const { pathname } = useLocation();
  const { data: user, isPending: isUserPending } = useUser();
  const { data: invitation, error, isPending } = useInvitation(token);
  const accept = useAcceptInvitation(token);
  const { mutate: logOut } = useLogout();

  if (isPending || isUserPending) {
    return <PageMessage>{t('common.loading')}</PageMessage>;
  }
  if (!invitation) {
    return (
      <Page card title={t('invitation.title')}>
        <ErrorMessage error={error} />
      </Page>
    );
  }

  const { businessName, email, role } = invitation;
  const search = `?next=${encodeURIComponent(pathname)}`;

  return (
    <Page card title={t('invitation.title')}>
      <p>
        {t('invitation.text', {
          business: businessName,
          role: t(`team.roles.${role}`),
        })}
      </p>

      {!user && (
        <>
          <p>{t('invitation.useEmail', { email })}</p>
          <Actions>
            <ButtonLink
              to={{ pathname: '../sign-up', search }}
              state={{ email }}
            >
              {t('auth.signUp')}
            </ButtonLink>
            <ButtonLink variant="outline" to={{ pathname: '../login', search }}>
              {t('auth.login')}
            </ButtonLink>
          </Actions>
        </>
      )}

      {user && user.email !== email && (
        <>
          <p>{t('invitation.otherEmail', { email, own: user.email })}</p>
          <Button
            onClick={() => {
              logOut();
            }}
          >
            {t('auth.logout')}
          </Button>
        </>
      )}

      {user?.email === email && (
        <Button
          disabled={accept.isPending}
          onClick={() => {
            accept.mutate();
          }}
        >
          {t('invitation.accept')}
        </Button>
      )}
      <ErrorMessage error={accept.error} />
    </Page>
  );
};
