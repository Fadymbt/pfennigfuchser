import { type RefObject, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import { useChoices } from '@/catalog/entries';
import type { Product } from '@/catalog/products';
import { SelectField } from '@/components/form';
import { Actions } from '@/components/page';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { emptyLine, fromProduct, type LineInput } from './line-input';

type AddLinesProps = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  onAdd: (line: LineInput) => void;
};

export const AddLines = ({ buttonRef, onAdd }: AddLinesProps) => {
  const { t, i18n } = useTranslation();
  const { id } = useCurrentBusiness();
  const { data } = useChoices<Product>(id, 'products');
  const [productId, setProductId] = useState('');

  const products = data?.entries ?? [];
  const product = products.find(({ id }) => id === productId) ?? products[0];

  return (
    <Panel title={t('invoices.addItems')}>
      {product && (
        <SelectField
          label={t('invoices.product')}
          name="product"
          value={product.id}
          options={products.map(({ id, name }) => ({ value: id, label: name }))}
          onValueChange={setProductId}
        />
      )}
      <Actions>
        {product && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onAdd(fromProduct(product, i18n.language));
            }}
          >
            {t('invoices.addProduct')}
          </Button>
        )}
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          onClick={() => {
            onAdd(emptyLine());
          }}
        >
          {t('invoices.addEmpty')}
        </Button>
      </Actions>
    </Panel>
  );
};
