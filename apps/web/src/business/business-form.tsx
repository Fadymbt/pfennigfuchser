import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckField, Field, FieldGroup, Form } from '@/components/form';
import type { BusinessDetails } from './business';

type BusinessFormProps = Omit<
  ComponentProps<typeof Form>,
  'onSubmit' | 'children'
> & {
  values: Partial<BusinessDetails>;
  onSubmit: (details: BusinessDetails) => void;
};

// The API expects null, not an empty text, for a field without a value.
const orNull = (value = '') => value.trim() || null;

export const BusinessForm = ({
  values,
  onSubmit,
  ...form
}: BusinessFormProps) => {
  const { t } = useTranslation();

  // The browser checks these fields first. The API checks all of them again.
  return (
    <Form
      {...form}
      onSubmit={(input) => {
        const { name = '', street = '', postalCode = '', city = '' } = input;
        const { contactName = '', contactEmail = '' } = input;
        onSubmit({
          name,
          street,
          postalCode,
          city,
          taxNumber: orNull(input.taxNumber),
          vatId: orNull(input.vatId),
          isSmallBusiness: input.isSmallBusiness === 'on',
          iban: orNull(input.iban),
          bic: orNull(input.bic),
          paymentTermDays: Number(input.paymentTermDays),
          contactName,
          contactEmail,
          contactPhone: orNull(input.contactPhone),
        });
      }}
    >
      <FieldGroup title={t('business.address')}>
        <Field
          label={t('business.name')}
          name="name"
          autoComplete="organization"
          maxLength={200}
          defaultValue={values.name}
        />
        <Field
          label={t('business.street')}
          name="street"
          autoComplete="street-address"
          maxLength={200}
          defaultValue={values.street}
        />
        <Field
          label={t('business.postalCode')}
          name="postalCode"
          autoComplete="postal-code"
          inputMode="numeric"
          pattern="\d{5}"
          defaultValue={values.postalCode}
        />
        <Field
          label={t('business.city')}
          name="city"
          autoComplete="address-level2"
          maxLength={200}
          defaultValue={values.city}
        />
      </FieldGroup>

      <FieldGroup title={t('business.tax')} hint={t('business.taxHint')}>
        <Field
          label={t('business.taxNumber')}
          hint={t('business.example', { value: '12/345/67890' })}
          name="taxNumber"
          required={false}
          pattern="[\d\/ ]{10,16}"
          defaultValue={values.taxNumber ?? ''}
        />
        <Field
          label={t('business.vatId')}
          hint={t('business.example', { value: 'DE123456789' })}
          name="vatId"
          required={false}
          pattern="\s*[Dd][Ee](\s*\d){9}\s*"
          defaultValue={values.vatId ?? ''}
        />
        <CheckField
          label={t('business.isSmallBusiness')}
          hint={t('business.isSmallBusinessHint')}
          name="isSmallBusiness"
          defaultChecked={values.isSmallBusiness}
        />
      </FieldGroup>

      <FieldGroup title={t('business.payment')}>
        <Field
          label="IBAN"
          name="iban"
          required={false}
          defaultValue={values.iban?.replace(/(.{4})(?=.)/g, '$1 ') ?? ''}
        />
        <Field
          label="BIC"
          name="bic"
          required={false}
          pattern="[A-Za-z]{6}[A-Za-z\d]{2}([A-Za-z\d]{3})?"
          defaultValue={values.bic ?? ''}
        />
        <Field
          label={t('business.paymentTermDays')}
          name="paymentTermDays"
          type="number"
          min={0}
          max={365}
          defaultValue={values.paymentTermDays ?? 14}
        />
      </FieldGroup>

      <FieldGroup
        title={t('business.contact')}
        hint={t('business.contactHint')}
      >
        <Field
          label={t('business.contactName')}
          name="contactName"
          autoComplete="name"
          maxLength={200}
          defaultValue={values.contactName}
        />
        <Field
          label={t('auth.email')}
          name="contactEmail"
          type="email"
          autoComplete="email"
          defaultValue={values.contactEmail}
        />
        <Field
          label={t('business.contactPhone')}
          hint={t('business.contactPhoneHint')}
          name="contactPhone"
          type="tel"
          autoComplete="tel"
          required={false}
          maxLength={200}
          defaultValue={values.contactPhone ?? ''}
        />
      </FieldGroup>
    </Form>
  );
};
