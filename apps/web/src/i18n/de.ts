import type { Texts } from './en';

export const de: Texts = {
  common: {
    loading: 'Wird geladen …',
    serverDown:
      'Der Server ist nicht erreichbar. Bitte laden Sie die Seite neu.',
  },
  landing: {
    slogan: 'Rechnungen für Selbstständige in Deutschland, auf den Cent genau.',
    code: 'Code auf GitHub ansehen',
  },
  auth: {
    login: 'Anmelden',
    logout: 'Abmelden',
    signUp: 'Registrieren',
    createAccount: 'Konto erstellen',
    noAccount: 'Noch kein Konto?',
    hasAccount: 'Schon ein Konto?',
    name: 'Ihr Name',
    email: 'E-Mail',
    password: 'Passwort',
    passwordHint: 'Mindestens 12 Zeichen',
  },
  settings: {
    title: 'Einstellungen',
    language: 'Sprache',
    appearance: 'Darstellung',
    light: 'Hell',
    dark: 'Dunkel',
    system: 'Wie das System',
  },
  errors: {
    emailTaken: 'Mit dieser E-Mail gibt es bereits ein Konto.',
    invalidCredentials: 'Die E-Mail oder das Passwort ist falsch.',
    tooManyTries: 'Zu viele Versuche. Bitte warten Sie eine Minute.',
    serverDown: 'Der Server ist nicht erreichbar.',
    unknown: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es noch einmal.',
  },
  home: {
    title: 'Start',
    welcome: 'Willkommen, {{name}}',
    next: 'Als Nächstes legen Sie hier Ihr Unternehmen an.',
  },
  notFound: {
    title: 'Seite nicht gefunden',
    text: 'Diese Seite gibt es nicht, oder Sie haben keinen Zugriff darauf.',
    back: 'Zur Startseite',
  },
};
