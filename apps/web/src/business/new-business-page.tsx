import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useUser } from '@/auth/user';
import { Page } from '@/components/page';
import { useCreateBusiness } from './business';
import { BusinessForm } from './business-form';

export const NewBusinessPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: user } = useUser();
  const create = useCreateBusiness();

  return (
    <Page title={t('business.add')}>
      <p>{t('business.addText')}</p>
      <BusinessForm
        values={{ contactName: user?.name, contactEmail: user?.email }}
        submitLabel={t('business.create')}
        isPending={create.isPending}
        error={create.error}
        onSubmit={(details) => {
          create.mutate(details, {
            onSuccess: ({ id }) => void navigate(`../${id}`),
          });
        }}
      />
    </Page>
  );
};
