import { calculateTotals } from '@pfennigfuchser/einvoice';
import { type ComponentProps, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import type { Client } from '@/catalog/clients';
import { useChoices } from '@/catalog/entries';
import { ButtonLink } from '@/components/button-link';
import {
  Field,
  FieldGroup,
  Form,
  LongField,
  SelectField,
} from '@/components/form';
import { Actions, PageMessage } from '@/components/page';
import { toDateInput } from '@/lib/format';
import { AddLines } from './add-lines';
import { InvoiceTotals } from './invoice-totals';
import {
  type Invoice,
  type InvoiceValues,
  useOwnDepartments,
} from './invoices';
import { LineFields } from './line-fields';
import { emptyLine, fromLine, type LineInput, toLine } from './line-input';

type InvoiceFormProps = Omit<
  ComponentProps<typeof Form>,
  'submitLabel' | 'onSubmit' | 'readOnly' | 'children'
> & {
  invoice?: Invoice;
  onSubmit: (values: InvoiceValues) => void;
};

// Keeps the current choice, even if it is archived by now.
const toOptions = (
  choices: { id: string; name: string }[],
  current?: { id: string; name: string },
) =>
  (!current || choices.some(({ id }) => id === current.id)
    ? choices
    : [current, ...choices]
  ).map(({ id, name }) => ({ value: id, label: name }));

export const InvoiceForm = ({
  invoice,
  onSubmit,
  ...form
}: InvoiceFormProps) => {
  const { t, i18n } = useTranslation();
  const business = useCurrentBusiness();
  const { data: clients } = useChoices<Client>(business.id, 'clients');
  const { data: departments } = useOwnDepartments(business.id);
  const [lines, setLines] = useState<LineInput[]>(
    () =>
      invoice?.lines.map((line) => fromLine(line, i18n.language)) ?? [
        emptyLine(),
      ],
  );
  const addButton = useRef<HTMLButtonElement>(null);

  if (!clients || !departments) {
    return <PageMessage>{t('common.loading')}</PageMessage>;
  }
  const clientOptions = toOptions(clients.entries, invoice?.client);
  const departmentOptions = toOptions(departments, invoice?.department);
  const [firstDepartment] = departmentOptions;

  if (clientOptions.length === 0) {
    return (
      <>
        <p>{t('invoices.noClients')}</p>
        <Actions>
          <ButtonLink to="../clients/new">{t('clients.add')}</ButtonLink>
        </Actions>
      </>
    );
  }
  if (!firstDepartment) return <p>{t('invoices.noDepartment')}</p>;

  const changeLines = (lines: LineInput[]) => {
    setLines(lines);
    form.onChange?.();
  };

  return (
    <Form
      {...form}
      submitLabel={t('invoices.saveDraft')}
      onSubmit={(input) => {
        const { clientId = '', serviceStart = '', note = '' } = input;
        onSubmit({
          clientId,
          departmentId: input.departmentId ?? firstDepartment.value,
          serviceStart,
          serviceEnd: input.serviceEnd || null, // empty for a single day
          paymentTermDays: Number(input.paymentTermDays),
          note: note.trim() || null,
          lines: lines.map(toLine),
        });
      }}
    >
      <FieldGroup title={t('invoices.basics')}>
        <SelectField
          label={t('invoices.client')}
          name="clientId"
          required
          defaultValue={invoice?.clientId ?? ''}
          options={[
            { value: '', label: t('invoices.choose') },
            ...clientOptions,
          ]}
        />
        {/* With one department there is nothing to choose. */}
        {departmentOptions.length > 1 && (
          <SelectField
            label={t('invoices.department')}
            name="departmentId"
            defaultValue={invoice?.departmentId ?? firstDepartment.value}
            options={departmentOptions}
          />
        )}
        <Field
          label={t('invoices.serviceStart')}
          name="serviceStart"
          type="date"
          defaultValue={invoice?.serviceStart ?? toDateInput(new Date())}
        />
        <Field
          label={t('invoices.serviceEnd')}
          name="serviceEnd"
          type="date"
          required={false}
          defaultValue={invoice?.serviceEnd ?? ''}
        />
        <Field
          label={t('business.paymentTermDays')}
          name="paymentTermDays"
          type="number"
          min={0}
          max={365}
          defaultValue={invoice?.paymentTermDays ?? business.paymentTermDays}
        />
      </FieldGroup>

      {lines.map((line, index) => (
        <LineFields
          key={line.key}
          number={index + 1}
          line={line}
          onChange={(change) => {
            changeLines(
              lines.map((other) =>
                other === line ? { ...line, ...change } : other,
              ),
            );
          }}
          {...(lines.length > 1 && {
            onRemove: () => {
              changeLines(lines.filter((other) => other !== line));
              // The removed button had the focus, so it needs a new place.
              addButton.current?.focus();
            },
          })}
        />
      ))}
      <AddLines
        buttonRef={addButton}
        onAdd={(line) => {
          changeLines([...lines, line]);
        }}
      />

      <InvoiceTotals
        totals={calculateTotals(lines.map(toLine), business.isSmallBusiness)}
        isSmallBusiness={business.isSmallBusiness}
      />
      <FieldGroup title={t('invoices.note')}>
        <LongField
          label={t('invoices.note')}
          name="note"
          required={false}
          maxLength={2000}
          defaultValue={invoice?.note ?? ''}
        />
      </FieldGroup>
    </Form>
  );
};
