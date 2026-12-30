import { Navigate, Route, Routes } from 'react-router';
import { RequireLogin, RequireLogout } from '@/auth/guards';
import { LoginPage } from '@/auth/login-page';
import { SignUpPage } from '@/auth/sign-up-page';
import { HomePage } from '@/home-page';
import { LandingPage } from '@/landing-page';

export const App = () => (
  <Routes>
    <Route index element={<LandingPage />} />
    <Route element={<RequireLogout />}>
      <Route path="login" element={<LoginPage />} />
      <Route path="sign-up" element={<SignUpPage />} />
    </Route>
    <Route element={<RequireLogin />}>
      <Route path="app" element={<HomePage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
