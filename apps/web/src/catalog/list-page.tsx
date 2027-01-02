import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { ButtonLink } from '@/components/button-link';
import { SelectField } from '@/components/form';
import { Actions, Page, PageMessage } from '@/components/page';
import { Pager } from '@/components/pager';
import { Panel, Row } from '@/components/panel';
import { SearchForm } from '@/components/search-form';
import { useListAddress } from '@/lib/list-address';
import { type Catalog, useEntries } from './entries';

export const ListPage = <Values,>({ kind, Summary }: Catalog<Values>) => {
  const { t } = useTranslation();
  const business = useCurrentBusiness();
  const { show, ...view } = useListAddress();
  const { data, isPending } = useEntries<Values>(business.id, kind, view);

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!data) {
    return <PageMessage role="alert">{t('common.serverDown')}</PageMessage>;
  }
  const { found, pageCount, entries } = data;

  return (
    <Page title={t(`${kind}.title`)}>
      {canWrite(business) && (
        <Actions>
          <ButtonLink to={`../${kind}/new`}>{t(`${kind}.add`)}</ButtonLink>
        </Actions>
      )}
      <Panel title={t(view.archived ? 'catalog.archived' : 'catalog.active')}>
        <SearchForm
          label={t(`${kind}.search`)}
          submitLabel={t('common.search')}
          value={view.search}
          onSearch={(search) => {
            show({ search });
          }}
        />
        <SelectField
          label={t('catalog.show')}
          name="archived"
          value={view.archived ? 'archived' : 'active'}
          options={[
            { value: 'active', label: t('catalog.active') },
            { value: 'archived', label: t('catalog.archived') },
          ]}
          onValueChange={(value) => {
            show({ archived: value === 'archived' });
          }}
        />
        <p role="status">
          {found === 0 && view.search
            ? t('catalog.noMatch')
            : t('catalog.found', { count: found })}
        </p>
        {entries.map((entry) => (
          <Row
            key={entry.id}
            title={<Link to={`../${kind}/${entry.id}`}>{entry.name}</Link>}
            text={<Summary entry={entry} />}
          />
        ))}
        <Pager
          page={view.page}
          pageCount={pageCount}
          onShow={(page) => {
            show({ page });
          }}
        />
      </Panel>
    </Page>
  );
};
