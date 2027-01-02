import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { Form } from '@/components/form';
import { Page } from '@/components/page';
import { type Catalog, useCreateEntry } from './entries';

export const NewEntryPage = <Values extends object>({
  kind,
  Fields,
  read,
}: Catalog<Values>) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const business = useCurrentBusiness();
  const create = useCreateEntry<Values>(business.id, kind);

  if (!canWrite(business)) return <Navigate to={`../${kind}`} replace />;

  return (
    <Page title={t(`${kind}.add`)}>
      <Form
        submitLabel={t('catalog.create')}
        isPending={create.isPending}
        error={create.error}
        onSubmit={(input) => {
          create.mutate(read(input), {
            onSuccess: () => void navigate(`../${kind}`),
          });
        }}
      >
        <Fields />
      </Form>
    </Page>
  );
};
