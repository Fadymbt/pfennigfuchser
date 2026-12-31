import { useTranslation } from 'react-i18next';
import { Page } from '@/components/page';
import { LeaveButton } from '@/team/leave-button';
import { useCurrentBusiness, useSaveBusiness } from './business';
import { BusinessForm } from './business-form';

export const BusinessSettingsPage = () => {
  const { t } = useTranslation();
  const business = useCurrentBusiness();
  const save = useSaveBusiness(business.id);
  const isOwner = business.role === 'owner';

  return (
    <Page title={t('business.details')}>
      {!isOwner && <p>{t('business.ownerOnly')}</p>}
      <BusinessForm
        key={business.id}
        values={business}
        readOnly={!isOwner}
        submitLabel={t('business.save')}
        isPending={save.isPending}
        error={save.error}
        success={save.isSuccess ? t('business.saved') : undefined}
        onChange={() => {
          if (save.isSuccess) save.reset();
        }}
        onSubmit={(details) => {
          save.mutate(details);
        }}
      />
      {!isOwner && <LeaveButton businessId={business.id} />}
    </Page>
  );
};
