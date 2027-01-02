import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { ButtonLink } from '@/components/button-link';
import { SelectField } from '@/components/form';
import { Actions, Page, PageMessage } from '@/components/page';
import { Pager } from '@/components/pager';
import { Panel, Row } from '@/components/panel';
import { SearchForm } from '@/components/search-form';
import { formatCents, formatDate, formatDay } from '@/lib/format';
import { useListAddress } from '@/lib/list-address';
import { statusFilters, useInvoices } from './invoices';
import { StatusBadge } from './status-badge';

export const InvoiceListPage = () => {
  const { t, i18n } = useTranslation();
  const business = useCurrentBusiness();
  const { search, page, show, ...address } = useListAddress();
  const status = statusFilters.find((status) => status === address.status);
  const { data, isPending } = useInvoices(business.id, {
    search,
    status,
    page,
  });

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
        <SelectField
          label={t('invoices.status')}
          name="status"
          value={status ?? ''}
          options={[
            { value: '', label: t('invoices.allStatuses') },
            ...statusFilters.map((status) => ({
              value: status,
              label: t(`invoices.statuses.${status}`),
            })),
          ]}
          onValueChange={(status) => {
            show({ status });
          }}
        />
        <p role="status">
          {found === 0 && (search || status)
            ? t('catalog.noMatch')
            : t('catalog.found', { count: found })}
        </p>
        {invoices.map((invoice) => (
          <Row
            key={invoice.id}
            title={
              <Link to={`../invoices/${invoice.id}`}>
                {invoice.number && `${invoice.number}, `}
                {invoice.client.name}
              </Link>
            }
            text={[
              formatCents(invoice.grossCents, i18n.language),
              invoice.issueDate
                ? formatDay(invoice.issueDate, i18n.language)
                : formatDate(new Date(invoice.createdAt), i18n.language),
              ...(invoice.status === 'sent' && invoice.dueDate
                ? [
                    t('invoices.due', {
                      date: formatDay(invoice.dueDate, i18n.language),
                    }),
                  ]
                : []),
              invoice.department.name,
            ].join(' · ')}
            actions={<StatusBadge invoice={invoice} />}
          />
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
