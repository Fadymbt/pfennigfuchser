import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Actions, Page, PageMessage } from '@/components/page';
import { Panel } from '@/components/panel';
import { SearchForm } from '@/components/search-form';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { NotFoundPage } from '@/not-found-page';
import { useManagedBusinesses } from './manage';
import { ManagedBusinessRow } from './managed-business-row';

export const ManagePage = () => {
  const { t } = useTranslation();
  // The search is in the address, so "Back" and a reload keep it.
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const { data, error, isPending } = useManagedBusinesses(search, page);

  const show = (search: string, page: number) => {
    setParams({
      ...(search && { search }),
      ...(page > 1 && { page: page.toString() }),
    });
  };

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
          submitLabel={t('manage.search')}
          value={search}
          onSearch={(search) => {
            show(search, 1);
          }}
        />
        <p role="status">{t('manage.found', { count: found })}</p>
        {businesses.map((business) => (
          <ManagedBusinessRow key={business.id} business={business} />
        ))}
        {pageCount > 1 && (
          <>
            <p>{t('manage.page', { page, pageCount })}</p>
            <Actions>
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => {
                  show(search, page - 1);
                }}
              >
                {t('manage.previous')}
              </Button>
              <Button
                variant="outline"
                disabled={page >= pageCount}
                onClick={() => {
                  show(search, page + 1);
                }}
              >
                {t('manage.next')}
              </Button>
            </Actions>
          </>
        )}
      </Panel>
    </Page>
  );
};
