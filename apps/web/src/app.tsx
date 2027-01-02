import { Navigate, Route, Routes } from 'react-router';
import { RequireLogin, RequireLogout } from '@/auth/guards';
import { LoginPage } from '@/auth/login-page';
import { SignUpPage } from '@/auth/sign-up-page';
import { BusinessArea } from '@/business/business-area';
import { BusinessSettingsPage } from '@/business/business-settings-page';
import { NewBusinessPage } from '@/business/new-business-page';
import { clients } from '@/catalog/clients';
import { EntryPage } from '@/catalog/entry-page';
import { ListPage } from '@/catalog/list-page';
import { NewEntryPage } from '@/catalog/new-entry-page';
import { products } from '@/catalog/products';
import { HomePage } from '@/home-page';
import { AccountLanguage, AddLanguage, LanguageFromUrl } from '@/i18n/routes';
import { InvoiceListPage } from '@/invoices/invoice-list-page';
import { InvoicePage } from '@/invoices/invoice-page';
import { NewInvoicePage } from '@/invoices/new-invoice-page';
import { LandingPage } from '@/landing-page';
import { Layout } from '@/components/layout';
import { InvitationPage } from '@/team/invitation-page';
import { DepartmentsPage } from '@/team/departments-page';
import { TeamArea } from '@/team/team-area';
import { TeamPage } from '@/team/team-page';
import { ManagePage } from '@/manage/manage-page';
import { NotFoundPage } from '@/not-found-page';

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<AddLanguage />} />
      <Route path="login" element={<AddLanguage />} />
      <Route path="sign-up" element={<AddLanguage />} />
      <Route path="app/*" element={<AddLanguage />} />
      <Route path="invite/:token" element={<AddLanguage />} />
      <Route path="manage" element={<AddLanguage />} />

      <Route path=":language" element={<LanguageFromUrl />}>
        <Route element={<RequireLogout />}>
          <Route index element={<LandingPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="sign-up" element={<SignUpPage />} />
        </Route>

        <Route path="invite/:token" element={<InvitationPage />} />

        <Route path="app" element={<RequireLogin />}>
          <Route element={<AccountLanguage />}>
            <Route index element={<HomePage />} />
            <Route path="new" element={<NewBusinessPage />} />
            <Route path=":businessId" element={<BusinessArea />}>
              <Route index element={<Navigate to="invoices" replace />} />
              <Route path="invoices" element={<InvoiceListPage />} />
              <Route path="invoices/new" element={<NewInvoicePage />} />
              <Route path="invoices/:invoiceId" element={<InvoicePage />} />
              <Route path="clients" element={<ListPage {...clients} />} />
              <Route
                path="clients/new"
                element={<NewEntryPage {...clients} />}
              />
              <Route
                path="clients/:entryId"
                element={<EntryPage {...clients} />}
              />
              <Route path="products" element={<ListPage {...products} />} />
              <Route
                path="products/new"
                element={<NewEntryPage {...products} />}
              />
              <Route
                path="products/:entryId"
                element={<EntryPage {...products} />}
              />
              <Route element={<TeamArea />}>
                <Route path="team" element={<TeamPage />} />
                <Route path="departments" element={<DepartmentsPage />} />
              </Route>
              <Route path="settings" element={<BusinessSettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>

        <Route path="manage" element={<RequireLogin />}>
          <Route element={<AccountLanguage />}>
            <Route index element={<ManagePage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
);
