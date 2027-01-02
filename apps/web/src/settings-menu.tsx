import { SettingsIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useLogout, useSaveLanguage, useUser } from '@/auth/user';
import { MenuLink } from '@/components/menu-link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type Language, setLanguage } from '@/i18n';
import { translatePath } from '@/i18n/routes';
import { readTheme, setTheme, type Theme, themes } from '@/theme';

const useChangeLanguage = () => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { data: user } = useUser();
  const { mutate: save } = useSaveLanguage();

  return (language: Language) => {
    if (user) save(language);

    // Only the "not found" page can have an address without a language.
    const translated = translatePath(pathname, language);
    if (translated === pathname) setLanguage(language);
    else void navigate({ pathname: translated, search }, { replace: true });
  };
};

export const SettingsMenu = () => {
  const { t, i18n } = useTranslation();
  const { data: user } = useUser();
  const { mutate: logOut } = useLogout();
  const changeLanguage = useChangeLanguage();
  const [theme, setCurrentTheme] = useState(readTheme);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('settings.title')}
        render={<Button variant="ghost" size="icon" />}
      >
        <SettingsIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {user && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                {user.name}
                <br />
                {user.email}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('settings.language')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={i18n.language}
            onValueChange={(language: Language) => {
              changeLanguage(language);
            }}
          >
            <DropdownMenuRadioItem value="de" lang="de">
              Deutsch
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en" lang="en">
              English
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('settings.appearance')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(value: Theme) => {
              setTheme(value);
              setCurrentTheme(value);
            }}
          >
            {themes.map((value) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {t(`settings.${value}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        {user && (
          <>
            <DropdownMenuSeparator />
            {user.isOperator && (
              <MenuLink to={`/${i18n.language}/manage`}>
                {t('manage.title')}
              </MenuLink>
            )}
            <DropdownMenuItem
              onClick={() => {
                logOut();
              }}
            >
              {t('auth.logout')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
