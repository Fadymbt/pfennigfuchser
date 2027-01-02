import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import { Field, FieldGroup, SelectField } from '@/components/form';
import { centsToInput, formatCents, inputToCents } from '@/lib/format';
import type { Catalog, Entry } from './entries';

export const units = [
  'piece',
  'hour',
  'day',
  'month',
  'kilometer',
  'flatRate',
] as const;
export const vatRates = ['standard', 'reduced', 'zero'] as const;

export type Product = {
  name: string;
  unit: (typeof units)[number];
  unitPriceCents: number;
  vatRate: (typeof vatRates)[number];
};

const ProductSummary = ({ entry }: { entry: Entry<Product> }) => {
  const { t, i18n } = useTranslation();
  const { isSmallBusiness } = useCurrentBusiness();
  const price = formatCents(entry.unitPriceCents, i18n.language);
  const text = `${price} / ${t(`products.units.${entry.unit}`)}`;

  return isSmallBusiness
    ? text
    : `${text} · ${t(`products.vatRates.${entry.vatRate}`)}`;
};

const ProductFields = ({ values }: { values?: Product }) => {
  const { t, i18n } = useTranslation();
  const { isSmallBusiness } = useCurrentBusiness();
  const vatRate = values?.vatRate ?? 'standard';

  return (
    <FieldGroup
      title={t('products.details')}
      {...(isSmallBusiness && { hint: t('products.noVat') })}
    >
      <Field
        label={t('products.name')}
        name="name"
        maxLength={200}
        defaultValue={values?.name}
      />
      <SelectField
        label={t('products.unit')}
        name="unit"
        defaultValue={values?.unit ?? 'hour'}
        options={units.map((unit) => ({
          value: unit,
          label: t(`products.units.${unit}`),
        }))}
      />
      <Field
        label={t('products.unitPrice')}
        hint={t('business.example', {
          value: centsToInput(8550, i18n.language),
        })}
        name="unitPrice"
        inputMode="decimal"
        pattern="\s*\d{1,7}([.,]\d{1,2})?\s*"
        defaultValue={
          values && centsToInput(values.unitPriceCents, i18n.language)
        }
      />
      {isSmallBusiness ? (
        <input type="hidden" name="vatRate" value={vatRate} />
      ) : (
        <SelectField
          label={t('products.vatRate')}
          name="vatRate"
          defaultValue={vatRate}
          options={vatRates.map((vatRate) => ({
            value: vatRate,
            label: t(`products.vatRates.${vatRate}`),
          }))}
        />
      )}
    </FieldGroup>
  );
};

export const products: Catalog<Product> = {
  kind: 'products',
  Summary: ProductSummary,
  Fields: ProductFields,
  read: ({ name = '', unit, unitPrice = '', vatRate }) => ({
    name,
    unit: unit as Product['unit'],
    unitPriceCents: inputToCents(unitPrice),
    vatRate: vatRate as Product['vatRate'],
  }),
};
