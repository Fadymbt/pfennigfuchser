export const en = {
  common: {
    loading: 'Loading…',
    serverDown: 'The server cannot be reached. Please reload the page.',
  },
  landing: {
    slogan: 'Invoices for freelancers in Germany, down to the last cent.',
    code: 'View the code on GitHub',
  },
  auth: {
    login: 'Log in',
    logout: 'Log out',
    signUp: 'Sign up',
    createAccount: 'Create your account',
    noAccount: 'No account yet?',
    hasAccount: 'Already have an account?',
    name: 'Your name',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 12 characters',
  },
  settings: {
    title: 'Settings',
    language: 'Language',
    appearance: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    system: 'Like the system',
  },
  errors: {
    emailTaken: 'An account with this email already exists.',
    invalidCredentials: 'The email or the password is wrong.',
    tooManyTries: 'Too many tries. Please wait a minute.',
    serverDown: 'The server cannot be reached.',
    unknown: 'Something went wrong. Please try again.',
  },
  home: {
    title: 'Home',
    welcome: 'Welcome, {{name}}',
    next: 'Next, you will add your business here.',
  },
  notFound: {
    title: 'Page not found',
    text: 'This page does not exist, or you do not have access to it.',
    back: 'Go to the start page',
  },
};

// Every other language must have the same texts, or the type check fails.
export type Texts = typeof en;
