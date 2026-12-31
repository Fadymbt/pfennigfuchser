import { Navigate, Route, Routes } from 'react-router';
import { RequireLogin, RequireLogout } from '@/auth/guards';
import { LoginPage } from '@/auth/login-page';
import { SignUpPage } from '@/auth/sign-up-page';
import { BusinessArea } from '@/business/business-area';
import { BusinessSettingsPage } from '@/business/business-settings-page';
import { NewBusinessPage } from '@/business/new-business-page';
import { HomePage } from '@/home-page';
import { AccountLanguage, AddLanguage, LanguageFromUrl } from '@/i18n/routes';
import { LandingPage } from '@/landing-page';
import { Layout } from '@/components/layout';
import { InvitationPage } from '@/team/invitation-page';
import { TeamPage } from '@/team/team-page';
import { NotFoundPage } from '@/not-found-page';

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<AddLanguage />} />
      <Route path="login" element={<AddLanguage />} />
      <Route path="sign-up" element={<AddLanguage />} />
      <Route path="app/*" element={<AddLanguage />} />
      <Route path="invite/:token" element={<AddLanguage />} />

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
              <Route index element={<Navigate to="settings" replace />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="settings" element={<BusinessSettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
);
