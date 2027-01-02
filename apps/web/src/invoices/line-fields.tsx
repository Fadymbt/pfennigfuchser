import { lineNetCents } from '@pfennigfuchser/einvoice';
import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import { units, vatRates } from '@/catalog/products';
import { Field, FieldGroup, LongField, SelectField } from '@/components/form';
import { Actions } from '@/components/page';
import { Button } from '@/components/ui/button';
import { formatCents } from '@/lib/format';
import {
  type LineInput,
  pricePattern,
  quantityPattern,
  toLine,
} from './line-input';

type LineFieldsProps = {
  number: number;
  line: LineInput;
  onChange: (change: Partial<LineInput>) => void;
  onRemove?: () => void;
};

export const LineFields = ({
  number,
  line,
  onChange,
  onRemove,
}: LineFieldsProps) => {
  const { t, i18n } = useTranslation();
  const { isSmallBusiness } = useCurrentBusiness();
  const amount = formatCents(lineNetCents(toLine(line)), i18n.language);

  return (
    <FieldGroup
      title={t('invoices.item', { number })}
      hint={t('invoices.lineTotal', { amount })}
      columns={4}
    >
      <LongField
        label={t('invoices.description')}
        maxLength={1000}
        value={line.description}
        onChange={(event) => {
          onChange({ description: event.target.value });
        }}
      />
      <Field
        label={t('invoices.quantity')}
        inputMode="decimal"
        pattern={quantityPattern}
        value={line.quantity}
        onChange={(event) => {
          onChange({ quantity: event.target.value });
        }}
      />
      <SelectField
        label={t('products.unit')}
        name="unit"
        value={line.unit}
        options={units.map((unit) => ({
          value: unit,
          label: t(`products.units.${unit}`),
        }))}
        onValueChange={(unit) => {
          onChange({ unit });
        }}
      />
      <Field
        label={t('invoices.unitPrice')}
        inputMode="decimal"
        pattern={pricePattern}
        value={line.unitPrice}
        onChange={(event) => {
          onChange({ unitPrice: event.target.value });
        }}
      />
      {!isSmallBusiness && (
        <SelectField
          label={t('products.vatRate')}
          name="vatRate"
          value={line.vatRate}
          options={vatRates.map((vatRate) => ({
            value: vatRate,
            label: t(`products.vatRates.${vatRate}`),
          }))}
          onValueChange={(vatRate) => {
            onChange({ vatRate });
          }}
        />
      )}
      {onRemove && (
        <Actions>
          <Button
            type="button"
            variant="outline"
            aria-label={t('invoices.removeItemFor', { number })}
            onClick={onRemove}
          >
            {t('invoices.removeItem')}
          </Button>
        </Actions>
      )}
    </FieldGroup>
  );
};
