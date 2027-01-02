import { useTranslation } from 'react-i18next';
import { Badge, type Tone } from '@/components/badge';
import type { InvoiceSummary } from './invoices';

const tones = {
  draft: 'neutral',
  pending: 'warning',
  sent: 'info',
  overdue: 'danger',
  paid: 'success',
  cancelled: 'neutral',
  cancellation: 'neutral',
} satisfies Record<string, Tone>;

type StatusBadgeProps = {
  invoice: Pick<InvoiceSummary, 'type' | 'status' | 'isOverdue'>;
};

export const StatusBadge = ({ invoice }: StatusBadgeProps) => {
  const { t } = useTranslation();
  const { type, status, isOverdue } = invoice;
  const shown = type === 'cancellation' ? type : isOverdue ? 'overdue' : status;

  return <Badge tone={tones[shown]} label={t(`invoices.statuses.${shown}`)} />;
};
