import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { ErrorMessage, Form } from '@/components/form';
import { Actions, Page, PageMessage } from '@/components/page';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { NotFoundPage } from '@/not-found-page';
import { type Catalog, useEntry, useSaveEntry } from './entries';

export const EntryPage = <Values extends object>({
  kind,
  Fields,
  read,
}: Catalog<Values>) => {
  const { t } = useTranslation();
  const { entryId = '' } = useParams();
  const business = useCurrentBusiness();
  const { data: entry, error } = useEntry<Values>(business.id, kind, entryId);
  const save = useSaveEntry<Values>(business.id, kind);
  const archive = useSaveEntry<Values>(business.id, kind);

  if (!entry) {
    if (!error) return <PageMessage>{t('common.loading')}</PageMessage>;
    return error instanceof ApiError && [400, 404].includes(error.status) ? (
      <NotFoundPage />
    ) : (
      <PageMessage role="alert">{t('common.serverDown')}</PageMessage>
    );
  }
  const isEditable = canWrite(business);

  return (
    <Page title={entry.name}>
      <Form
        submitLabel={t('business.save')}
        isPending={save.isPending}
        error={save.error}
        {...(save.isSuccess && { success: t('business.saved') })}
        readOnly={!isEditable}
        onChange={() => {
          if (save.isSuccess) save.reset();
        }}
        onSubmit={(input) => {
          save.mutate({ ...entry, ...read(input) });
        }}
      >
        <Fields values={entry} />
      </Form>
      {isEditable && (
        <Panel
          title={t(entry.isArchived ? 'catalog.restore' : 'catalog.archive')}
          text={t('catalog.archiveHint')}
        >
          <Actions>
            <Button
              variant="outline"
              disabled={archive.isPending}
              onClick={() => {
                archive.mutate({ ...entry, isArchived: !entry.isArchived });
              }}
            >
              {t(entry.isArchived ? 'catalog.restore' : 'catalog.archive')}
            </Button>
          </Actions>
          <ErrorMessage error={archive.error} />
        </Panel>
      )}
    </Page>
  );
};
