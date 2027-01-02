import { useTranslation } from 'react-i18next';
import { Panel, Row } from '@/components/panel';
import { formatTime } from '@/lib/format';
import type { Invoice } from './invoices';

type InvoiceHistoryProps = Pick<Invoice, 'events'>;

export const InvoiceHistory = ({ events }: InvoiceHistoryProps) => {
  const { t, i18n } = useTranslation();

  return (
    <Panel title={t('invoices.history')}>
      {events.map(({ id, action, comment, createdAt, userName }) => (
        <Row
          key={id}
          title={t(`invoices.actions.${action}`)}
          text={[
            formatTime(new Date(createdAt), i18n.language),
            userName ?? t('invoices.deletedUser'),
          ].join(' · ')}
        >
          {comment && <p>{comment}</p>}
        </Row>
      ))}
    </Panel>
  );
};
