import { Route, Routes } from 'react-router';
import { RequireLogin, RequireLogout } from '@/auth/guards';
import { LoginPage } from '@/auth/login-page';
import { SignUpPage } from '@/auth/sign-up-page';
import { HomePage } from '@/home-page';
import { LandingPage } from '@/landing-page';
import { Layout } from '@/layout';
import { NotFoundPage } from '@/not-found-page';

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route element={<RequireLogout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="sign-up" element={<SignUpPage />} />
      </Route>
      <Route path="app" element={<RequireLogin />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);
