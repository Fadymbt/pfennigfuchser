import { useTranslation } from 'react-i18next';
import { Page, PageMessage } from '@/components/page';
import { Pager } from '@/components/pager';
import { Panel } from '@/components/panel';
import { SearchForm } from '@/components/search-form';
import { ApiError } from '@/lib/api';
import { useListAddress } from '@/lib/list-address';
import { NotFoundPage } from '@/not-found-page';
import { useManagedBusinesses } from './manage';
import { ManagedBusinessRow } from './managed-business-row';

export const ManagePage = () => {
  const { t } = useTranslation();
  const { search, page, show } = useListAddress();
  const { data, error, isPending } = useManagedBusinesses(search, page);

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!data) {
    // The API answers 404 to everybody who is not an operator.
    return error instanceof ApiError && error.status === 404 ? (
      <NotFoundPage />
    ) : (
      <PageMessage role="alert">{t('common.serverDown')}</PageMessage>
    );
  }

  const { totals, found, pageCount, businesses } = data;

  return (
    <Page title={t('manage.title')}>
      <p>{t('manage.totals', totals)}</p>
      <Panel title={t('manage.businesses')} text={t('manage.privacy')}>
        <SearchForm
          label={t('manage.searchLabel')}
          submitLabel={t('common.search')}
          value={search}
          onSearch={(search) => {
            show({ search });
          }}
        />
        <p role="status">{t('manage.found', { count: found })}</p>
        {businesses.map((business) => (
          <ManagedBusinessRow key={business.id} business={business} />
        ))}
        <Pager
          page={page}
          pageCount={pageCount}
          onShow={(page) => {
            show({ page });
          }}
        />
      </Panel>
    </Page>
  );
};
