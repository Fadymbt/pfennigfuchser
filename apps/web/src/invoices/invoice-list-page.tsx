import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { ButtonLink } from '@/components/button-link';
import { Actions, Page, PageMessage } from '@/components/page';
import { Pager } from '@/components/pager';
import { Panel, Row } from '@/components/panel';
import { SearchForm } from '@/components/search-form';
import { formatCents, formatDate } from '@/lib/format';
import { useListAddress } from '@/lib/list-address';
import { useInvoices } from './invoices';

export const InvoiceListPage = () => {
  const { t, i18n } = useTranslation();
  const business = useCurrentBusiness();
  const { search, page, show } = useListAddress();
  const { data, isPending } = useInvoices(business.id, search, page);

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!data) {
    return <PageMessage role="alert">{t('common.serverDown')}</PageMessage>;
  }
  const { found, pageCount, invoices } = data;

  return (
    <Page title={t('invoices.title')}>
      {canWrite(business) && (
        <Actions>
          <ButtonLink to="../invoices/new">{t('invoices.add')}</ButtonLink>
        </Actions>
      )}
      <Panel title={t('invoices.all')}>
        <SearchForm
          label={t('invoices.search')}
          submitLabel={t('common.search')}
          value={search}
          onSearch={(search) => {
            show({ search });
          }}
        />
        <p role="status">
          {found === 0 && search
            ? t('catalog.noMatch')
            : t('catalog.found', { count: found })}
        </p>
        {invoices.map(
          ({ id, status, createdAt, client, department, grossCents }) => (
            <Row
              key={id}
              title={
                <Link to={`../invoices/${id}`}>
                  {client.name}, {formatCents(grossCents, i18n.language)}
                </Link>
              }
              text={[
                t(`invoices.statuses.${status}`),
                formatDate(new Date(createdAt), i18n.language),
                department.name,
              ].join(' · ')}
            />
          ),
        )}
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
