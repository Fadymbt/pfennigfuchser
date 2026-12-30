export const themes = ['light', 'dark', 'system'] as const;

export type Theme = (typeof themes)[number];

const STORAGE_KEY = 'theme';

const systemIsDark = () => window.matchMedia('(prefers-color-scheme: dark)');

export const readTheme = (): Theme => {
  const saved = localStorage.getItem(STORAGE_KEY);
  return themes.find((theme) => theme === saved) ?? 'system';
};

const applyTheme = () => {
  const theme = readTheme();
  const isDark =
    theme === 'dark' || (theme === 'system' && systemIsDark().matches);

  document.documentElement.classList.toggle('dark', isDark);
};

export const setTheme = (theme: Theme) => {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme();
};

// Also follows the system when it changes, for example in the evening.
export const startTheme = () => {
  applyTheme();
  systemIsDark().addEventListener('change', applyTheme);
};
