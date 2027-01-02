import { useTranslation } from 'react-i18next';
import { Field, FieldGroup } from '@/components/form';
import type { Catalog } from './entries';

export type Client = {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  email: string | null;
  vatId: string | null;
  buyerReference: string | null;
};

const ClientFields = ({ values }: { values?: Client }) => {
  const { t } = useTranslation();

  return (
    <>
      <FieldGroup title={t('business.address')}>
        <Field
          label={t('clients.name')}
          name="name"
          maxLength={200}
          defaultValue={values?.name}
        />
        <Field
          label={t('business.street')}
          name="street"
          maxLength={200}
          defaultValue={values?.street}
        />
        <Field
          label={t('business.postalCode')}
          name="postalCode"
          inputMode="numeric"
          pattern="\d{5}"
          defaultValue={values?.postalCode}
        />
        <Field
          label={t('business.city')}
          name="city"
          maxLength={200}
          defaultValue={values?.city}
        />
      </FieldGroup>
      <FieldGroup title={t('clients.invoice')}>
        <Field
          label={t('auth.email')}
          hint={t('clients.emailHint')}
          name="email"
          type="email"
          required={false}
          defaultValue={values?.email ?? ''}
        />
        <Field
          label={t('business.vatId')}
          hint={t('business.example', { value: 'DE123456789' })}
          name="vatId"
          required={false}
          pattern="\s*[Dd][Ee](\s*\d){9}\s*"
          defaultValue={values?.vatId ?? ''}
        />
        <Field
          label={t('clients.buyerReference')}
          hint={t('clients.buyerReferenceHint')}
          name="buyerReference"
          required={false}
          maxLength={200}
          defaultValue={values?.buyerReference ?? ''}
        />
      </FieldGroup>
    </>
  );
};

// The API expects null, not an empty text, for a field without a value.
const orNull = (value = '') => value.trim() || null;

export const clients: Catalog<Client> = {
  kind: 'clients',
  Summary: ({ entry }) => `${entry.postalCode} ${entry.city}`,
  Fields: ClientFields,
  read: ({ name = '', street = '', postalCode = '', city = '', ...input }) => ({
    name,
    street,
    postalCode,
    city,
    email: orNull(input.email),
    vatId: orNull(input.vatId),
    buyerReference: orNull(input.buyerReference),
  }),
};
