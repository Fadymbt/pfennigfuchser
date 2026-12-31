import { PlusIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MenuLink } from '@/components/menu-link';
import { DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useBusinesses } from './business';

/** The entries of the menu to open another business or to add one. */
export const BusinessSwitcher = ({ currentId }: { currentId: string }) => {
  const { t } = useTranslation();
  const { data: businesses = [] } = useBusinesses();

  return (
    <>
      {businesses.map(({ id, name }) => (
        <MenuLink key={id} to={`../${id}`} isCurrent={id === currentId}>
          {name}
        </MenuLink>
      ))}
      {businesses.length > 0 && <DropdownMenuSeparator />}
      <MenuLink to="../new">
        <PlusIcon />
        {t('business.add')}
      </MenuLink>
    </>
  );
};
