import {
  Building2Icon,
  ContactIcon,
  FileTextIcon,
  NetworkIcon,
  PackageIcon,
  UsersIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Outlet, useParams } from 'react-router';
import { Notice, PageMessage } from '@/components/page';
import { SideMenu, SideMenuLink } from '@/components/side-menu';
import { ApiError } from '@/lib/api';
import { NotFoundPage } from '@/not-found-page';
import { useBusiness } from './business';
import { BusinessSwitcher } from './business-switcher';

// The frame around all pages of one business.
export const BusinessArea = () => {
  const { t } = useTranslation();
  const { businessId = '' } = useParams();
  const { data: business, error, isPending } = useBusiness(businessId);

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!business) {
    // 404: no access or no such business. 400: the address holds no valid id.
    return error instanceof ApiError && [400, 404].includes(error.status) ? (
      <NotFoundPage />
    ) : (
      <PageMessage role="alert">{t('common.serverDown')}</PageMessage>
    );
  }

  return (
    <SideMenu
      title={business.name}
      titleMenu={<BusinessSwitcher currentId={business.id} />}
      links={
        <>
          <SideMenuLink to="invoices" icon={<FileTextIcon />}>
            {t('invoices.title')}
          </SideMenuLink>
          <SideMenuLink to="clients" icon={<ContactIcon />}>
            {t('clients.title')}
          </SideMenuLink>
          <SideMenuLink to="products" icon={<PackageIcon />}>
            {t('products.title')}
          </SideMenuLink>
          {business.role === 'owner' && (
            <>
              <SideMenuLink to="team" icon={<UsersIcon />}>
                {t('team.title')}
              </SideMenuLink>
              <SideMenuLink to="departments" icon={<NetworkIcon />}>
                {t('team.departments')}
              </SideMenuLink>
            </>
          )}
          <SideMenuLink to="settings" icon={<Building2Icon />}>
            {t('business.details')}
          </SideMenuLink>
        </>
      }
    >
      {business.isSuspended && <Notice>{t('business.suspended')}</Notice>}
      {/* The key keeps the input for one business out of the next one. */}
      <Outlet key={business.id} context={business} />
    </SideMenu>
  );
};
